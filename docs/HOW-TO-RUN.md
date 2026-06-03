# How to Run — TZW Fire Extinguisher Management System

This is the practical runbook. There are **two ways** to run the system, and
both work from the same codebase:

| Mode | What it is | When to use |
|------|------------|-------------|
| **A. Docker (microservices)** | 5 services + nginx gateway + PostgreSQL, all in containers | The "real" deployment — show this to the examiner |
| **B. Local (modular monolith)** | One Node process (`SERVICE=all`) + your local PostgreSQL | Quick dev / debugging without Docker |

---

## Prerequisites

- **Docker Desktop** (for Mode A) — must show **"Engine running"**.
- **Node.js 20+** and **PostgreSQL 16** (for Mode B).
- A `.env` file in the project root (copy from `.env.example` and fill in).

---

## Mode A — Run with Docker (recommended for the demo)

From the project root (`D:\NE_restful\twz-ltd`):

```bash
docker compose up --build      # first time: builds image, pulls Postgres/nginx
# or, after the first build:
docker compose up -d            # detached (background)
```

What happens, in order:

1. **postgres** container starts and becomes *healthy* (`pg_isready`).
2. **migrate** job runs once: `sequelize-cli db:migrate` then `db:seed:all`
   (creates tables + the default admin). It exits 0 and stops.
3. The **five service containers** start (each is the same image with a
   different `SERVICE` and `PORT`):
   - auth-service `:5001`, user-service `:5002`, extinguisher-service `:5003`,
     inspection-service `:5004`, report-service `:5005`.
4. The **gateway** (nginx) starts on host port **8080** and routes
   `/api/v1/*` to the right service.

### Access points

| URL | What |
|-----|------|
| http://localhost:8080 | API gateway (single entry point) |
| http://localhost:8080/api-docs | **Swagger UI** (interactive API docs) |
| http://localhost:8080/health | Gateway health check |
| localhost:**5433** | PostgreSQL (mapped off 5432 to avoid clashing with a local DB) |

### Default login (created by the seeder)

```
email:    kpntare@gmail.com
password: Admin@1234
role:     admin
```

### Everyday Docker commands

```bash
docker compose ps                      # status of all containers
docker compose logs -f auth-service    # tail one service's logs
docker compose logs -f gateway         # tail the gateway
docker compose restart report-service  # restart one service
docker compose down                    # stop everything (KEEPS the DB volume)
docker compose down -v                 # stop AND delete the DB volume (fresh start)
docker compose up -d --scale report-service=3   # run 3 report replicas (HA demo)
```

---

## Mode B — Run locally without Docker (modular monolith)

Use this if Docker isn't available. Requires a local PostgreSQL.

```bash
# 1. Install dependencies
npm install

# 2. Make sure .env points at your local DB:
#    DB_HOST=localhost   DB_PORT=5432   SERVICE=all

# 3. Create schema + seed the admin
npm run migrate
npm run seed

# 4. Start the API (single process, all routes)
npm start            # or: npm run dev  (auto-reload with nodemon)
```

Access points (Mode B):

| URL | What |
|-----|------|
| http://localhost:5000 | API root |
| http://localhost:5000/api-docs | Swagger UI |

> The same image powers both modes. `SERVICE=all` (the default) mounts every
> route in one process; in Docker each container sets `SERVICE=auth`, `=report`,
> etc., so it mounts only its own slice.

---

## 60-second demo script (what to click/run in front of the examiner)

1. `docker compose ps` → show all 7 containers healthy.
2. Open **http://localhost:8080/api-docs** → show the full API.
3. In Swagger, **POST /api/v1/auth/login** with the admin creds → copy the `token`.
4. Click **Authorize** (top right), paste `Bearer <token>`.
5. **POST /api/v1/extinguishers** → register one (serialNumber, building, type, size, dates).
6. **GET /api/v1/extinguishers** → show pagination/search/filter.
7. **GET /api/v1/reports/inventory** → show live aggregation.
8. **GET /api/v1/reports/compliance/export?format=pdf** → download a PDF report.
9. `docker compose logs -f gateway` → show the request being routed to a service.

This proves: gateway routing, JWT auth, RBAC, CRUD, reporting, and export.

---

## Quick API reference (all via the gateway, prefix `http://localhost:8080`)

| Method | Path | Service | Auth |
|--------|------|---------|------|
| POST | `/api/v1/auth/register` | auth | public |
| POST | `/api/v1/auth/login` | auth | public |
| GET | `/api/v1/auth/me` | auth | any |
| PUT | `/api/v1/auth/profile` | auth | any |
| PUT | `/api/v1/auth/change-password` | auth | any |
| GET | `/api/v1/users` | user | admin |
| PUT | `/api/v1/users/:id/role` | user | admin |
| DELETE | `/api/v1/users/:id` | user | admin |
| POST/GET | `/api/v1/extinguishers` | extinguisher | varies |
| GET/PUT/DELETE | `/api/v1/extinguishers/:id` | extinguisher | varies |
| POST/GET | `/api/v1/inspections` | inspection | varies |
| POST/GET | `/api/v1/maintenance` | inspection | varies |
| GET | `/api/v1/reports/{inventory,inspections,extinguishers,compliance,maintenance}` | report | admin/inspector |
| GET | `/api/v1/reports/*/export?format=csv\|pdf` | report | admin/inspector |
| GET | `/api/v1/extinguishers/export?format=csv\|pdf` | extinguisher | admin |

## API testing & database export

```bash
npm test              # Jest + Supertest (needs DB + seed)
npm run db:export     # pg_dump → exports/*.sql
```

See **[API-TESTING-AND-DEPLOYMENT.md](./API-TESTING-AND-DEPLOYMENT.md)** for Activity 5 (tests, CSV exports, Postman, deployment checklist).

---

## Troubleshooting

| Symptom | Cause | Fix |
|---------|-------|-----|
| `npipe ... dockerDesktopLinuxEngine ... cannot find the file` | Docker Desktop engine not running | Start Docker Desktop, wait for "Engine running", retry |
| `port is already allocated` on 8080 / 5433 | Something else uses the port | Stop it, or change the host port in `docker-compose.yml` |
| Services exit immediately | DB not ready / wrong creds | Check `.env`; `docker compose logs migrate` and `... postgres` |
| `seed` says "already exists" | Admin already seeded | Harmless — the migrate job ignores seed failures (`|| true`) |
| Swagger "Try it out" hits the wrong host | `GATEWAY_URL` | It's set to `http://localhost:8080` in compose; pick that server in Swagger's dropdown |
| Want a totally clean DB | Old volume | `docker compose down -v` then `docker compose up --build` |
| **502 Bad Gateway** from frontend or Swagger | Nginx cached old container IP after rebuild | `docker compose restart gateway` (fixed in `gateway/nginx.conf` with Docker DNS resolver). Or use **manual mode** below. |

### Manual mode (no Docker for API)

1. PostgreSQL running locally (`5432`) or Docker Postgres only (`DB_PORT=5433` on host).
2. `cd twz-ltd` → `npm run migrate` → `npm run seed` → `npm start` (port **5000**, `SERVICE=all`).
3. Frontend: `copy .env.manual .env.local` in `RestFul-frontend`, then `npm run dev` (proxies to **5000**).

See `twz-fronted/RestFul-frontend/README-TZW.md` for details.

---

## Where things live (file map)

```
twz-ltd/
├── Dockerfile                 # one image for all services + migrate job
├── docker-compose.yml         # postgres + migrate + 5 services + gateway
├── gateway/nginx.conf         # routes /api/v1/* to each service
├── app.js                     # mounts routes by SERVICE env var
├── server.js                  # boots the HTTP server
├── config/                    # database.js, config.js (CLI), swagger.js
├── routes/  controllers/  services/  validators/  middleware/  models/
├── migrations/  seeders/      # schema + default admin
├── utils/                     # logger, paginate, exportPdf, exportCsv, sendEmail
└── docs/                      # this runbook, architecture, walkthrough
```
