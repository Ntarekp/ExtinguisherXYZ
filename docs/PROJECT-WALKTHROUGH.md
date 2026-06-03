# Project Walkthrough & Examiner Q&A — TZW Fire Extinguisher Management System

This document explains **what was built, how, and why**, then anticipates the
questions an examiner is likely to ask (especially about Docker and running the
system). Read it once and you can defend any part of the project.

---

## 1. One-paragraph summary

TZW LTD's legacy monolith was migrated to a **RESTful microservices
architecture**. The system is split into **five independently deployable
services** (Authentication, User Management, Fire Extinguisher Management,
Inspection & Maintenance, Reporting) that sit behind a single **nginx API
gateway**. They are built from **one Docker image** and share **one PostgreSQL
database**. Authentication is **JWT-based** with **role-based access control**
(admin / inspector / user). All APIs are documented with **Swagger/OpenAPI**.
The whole stack is orchestrated with **Docker Compose**.

---

## 2. Technology stack and why each piece

| Layer | Choice | Why |
|-------|--------|-----|
| Runtime | **Node.js 20** | Allowed by the brief; non-blocking I/O suits an API. |
| Web framework | **Express 5** | Minimal, well-understood REST framework. |
| ORM | **Sequelize 6** | Models, migrations, seeders, and safe parameterised queries (SQL-injection protection). |
| Database | **PostgreSQL 16** | Relational data with strong constraints; good for compliance reporting joins. |
| Auth | **jsonwebtoken + bcryptjs** | Stateless JWT auth; bcrypt one-way password hashing. |
| Validation | **express-validator** | Per-route input rules → structured 400 errors. |
| Security | **helmet, cors, express-rate-limit** | Secure headers, CORS policy, brute-force throttling. |
| Docs | **swagger-jsdoc + swagger-ui-express** | OpenAPI spec generated from route annotations. |
| Logging | **morgan + custom logger** | HTTP access logs + app/error logs to file. |
| Reports/export | **pdfkit, custom CSV, moment** | PDF/CSV export and date handling. |
| Gateway | **nginx** | Reverse proxy / single entry point / load balancing. |
| Orchestration | **Docker + Docker Compose** | Reproducible multi-container deployment. |

---

## 3. How the microservices split works (the key idea)

Rather than maintaining five separate codebases, the project uses **one image,
one codebase**, and selects behaviour at runtime with the `SERVICE`
environment variable. In `app.js`:

```js
const SERVICE = (process.env.SERVICE || "all").toLowerCase();
const enabled = (name) => SERVICE === "all" || SERVICE === name;

if (enabled("auth"))         app.use("/api/v1/auth", require("./routes/auth.routes"));
if (enabled("user"))         app.use("/api/v1/users", require("./routes/user.routes"));
if (enabled("extinguisher")) app.use("/api/v1/extinguishers", require("./routes/extinguisher.routes"));
if (enabled("inspection"))   { /* inspections + maintenance */ }
if (enabled("report"))       app.use("/api/v1/reports", require("./routes/report.routes"));
```

- In **Docker**, each container sets `SERVICE=auth`, `SERVICE=report`, etc., so
  it only mounts and serves its own routes — a genuinely independent process.
- Locally with `SERVICE=all`, every route runs in one process (modular monolith)
  for easy development.

This is the **"shared-codebase microservices"** pattern. It gives independent
deployability and isolation **without** the cost of separate databases and
inter-service network calls — a deliberate trade-off explained in §6.

---

## 4. Request flow (end to end)

```
React SPA ──HTTP+JWT──▶ nginx gateway (:8080) ──▶ matching service container ──▶ Sequelize ──▶ PostgreSQL
```

Example: `GET http://localhost:8080/api/v1/reports/inventory`
1. nginx matches `location /api/v1/reports` → proxies to `report-service:5005`.
2. report-service runs middleware (helmet → cors → rate-limit → morgan →
   `verifyToken`) then the controller → service → SQL aggregation.
3. JSON response returns through nginx to the client.

---

## 5. Security implementation (maps to the brief's checklist)

| Requirement | How it's done |
|-------------|---------------|
| JWT authentication | `jsonwebtoken`, HS256, payload `{ userId, role }`, expiry from `JWT_EXPIRES_IN`. |
| RBAC | `authorise([roles])` middleware checks `req.user.role`. |
| Password hashing | `bcryptjs`, 10 salt rounds; passwords stripped from every response via model `toJSON`. |
| Secure session mgmt | Stateless tokens; expiry enforced; 401 on invalid/expired. |
| CORS protection | `cors` middleware. |
| Input validation | `express-validator` rule sets + central `validate` middleware. |
| Rate limiting | `express-rate-limit` — 100 requests / 15 min / IP. |
| SQL-injection prevention | Sequelize parameterised queries (no string concatenation). |
| XSS / secure headers | `helmet`. |
| Structured errors | `asyncHandler` + global error handler → `{ success, message }`. |

---

## 6. Design decisions you should be ready to defend

**Q: Why one shared database instead of one DB per service?**
A pure microservices ideal is share-nothing (a DB per service). But the
reporting service needs to aggregate across extinguishers, inspections and
maintenance. With separate databases that means duplicating data and making
inter-service API calls for every report — added complexity and eventual
consistency problems. For this system's size, a **shared database with clear
service boundaries** keeps reports correct and fast while still giving
independent deployability. (The path to full share-nothing is documented in
`system-architecture.md §8`.)

**Q: Why combine Inspection and Maintenance into one service?**
They operate on the same aggregate — an extinguisher's lifecycle — and a
maintenance record is usually the outcome of an inspection. Keeping them in one
service keeps that transaction boundary clean. The brief lists six logical
services; this maps to five deployable units.

**Q: Why a gateway?**
The frontend talks to **one URL** (`:8080`). The gateway hides the internal
service topology, centralises routing, and is the natural place for load
balancing and (future) TLS. Services can be split, merged, or scaled without
the client knowing.

---

## 7. Anticipated examiner questions — with answers

### About Docker

**Q: What is Docker doing here?**
Each microservice, the gateway, and PostgreSQL run as isolated **containers**.
`docker-compose.yml` declares them and how they connect. One command brings the
whole system up reproducibly on any machine.

**Q: Why does every service use the same image?**
To avoid five duplicate codebases. The image is built once from the
`Dockerfile`; each container differs only by its `SERVICE` and `PORT`
environment variables. This is efficient and guarantees the services stay in sync.

**Q: How do the services find each other?**
Docker Compose puts them on a private network with DNS. nginx reaches a service
by its compose name, e.g. `http://auth-service:5001`.

**Q: How are migrations run in Docker?**
A one-shot `migrate` service runs `sequelize-cli db:migrate` then `db:seed:all`
**before** any app service starts (`depends_on: condition: service_completed_successfully`).
So the schema and the default admin always exist before traffic arrives.

**Q: How do you know a container is healthy?**
Every service exposes `GET /health`. Compose healthchecks poll it; Postgres uses
`pg_isready`. `docker compose ps` shows the health state.

**Q: Why is Postgres on host port 5433, not 5432?**
The container listens on 5432 internally, but it's mapped to **host 5433** so it
doesn't clash with a PostgreSQL already running on the developer's machine.
Services still connect internally on 5432.

**Q: How would you scale this?**
Services are stateless (identity travels in the JWT), so any service can run
multiple replicas: `docker compose up -d --scale report-service=3`. nginx
load-balances across them. This demonstrates the brief's scalability / HA goals.

**Q: What happens if one service crashes?**
Only that capability degrades — e.g. reports go down but login and inspections
keep working. `restart: unless-stopped` brings the crashed container back.

### About running it

**Q: How do I start the whole system?**
`docker compose up --build`, then open `http://localhost:8080/api-docs`.

**Q: Can it run without Docker?**
Yes — `npm install`, `npm run migrate`, `npm run seed`, `npm start`. That runs
the modular monolith (`SERVICE=all`) on port 5000. (See `HOW-TO-RUN.md`.)

**Q: Where are the API docs?**
Swagger UI at `/api-docs`, served through the gateway. The raw OpenAPI JSON is
at `/api-docs.json`.

**Q: How do I authenticate to test endpoints?**
Login at `POST /api/v1/auth/login` (admin: `kpntare@gmail.com` / `Admin@1234`),
copy the returned token, click **Authorize** in Swagger, paste `Bearer <token>`.

### About architecture

**Q: Is this "real" microservices or a monolith?**
In Docker it's real microservices — five independent processes/containers behind
a gateway, each independently deployable and scalable. The shared codebase and
shared database are deliberate, documented trade-offs (see §6), not an accident.

**Q: How is this more maintainable than the old monolith?**
Clear service boundaries (each owns its routes/controllers/services/validators),
independent deployment and scaling, failure isolation, and a single documented
API surface via Swagger.

---

## 8. What was actually delivered (status)

| Area | Status |
|------|--------|
| 5 microservices + API gateway | ✅ Built, containerised, verified end-to-end |
| Auth (register/login/JWT/me/profile/password) + RBAC | ✅ |
| User management (list/role/deactivate) | ✅ |
| Extinguisher CRUD + list/search/filter/sort + export | ✅ |
| Inspection scheduling + maintenance logging | ✅ |
| Reporting (inventory/inspection/compliance/maintenance) + CSV/PDF | ✅ |
| Swagger/OpenAPI docs | ✅ at `/api-docs` |
| Database migrations + seed (default admin) | ✅ |
| Docker Compose orchestration | ✅ verified (`docker compose up --build`) |
| Architecture & run documentation | ✅ this folder |
| **Frontend (React)** | ✅ `RestFul-frontend` wired to gateway |
| **Automated API tests** | ✅ Jest + Supertest — `npm test` (`tests/api.test.js`) |
| **Password recovery** | ✅ `POST /auth/forgot-password`, `POST /auth/reset-password` |
| **Email notifications** | ✅ welcome, reset, inspection assign, daily admin digest (`notification-service`) |
| **Database export** | ✅ `npm run db:export` → `exports/*.sql` |
| **CSV exports (all reports)** | ✅ `/reports/*/export`, `/extinguishers/export` |
| **Postman collection** | ✅ `docs/postman/TZW-API.postman_collection.json` |
| **ERD** | ✅ `docs/database.dbml` |

---

## 9. Companion documents

- `docs/HOW-TO-RUN.md` — step-by-step run guide + demo script + troubleshooting.
- `docs/API-TESTING-AND-DEPLOYMENT.md` — Activity 5: tests, exports, deployment.
- `docs/system-architecture.md` — full architecture, diagrams, topology.
- `docs/frontend-architecture.md` — planned React frontend design.
