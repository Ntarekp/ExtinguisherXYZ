# System Architecture — TZW Fire Extinguisher Management System

**Architecture style:** RESTful microservices (shared-database variant)
**Status:** Backend implemented; nginx API gateway + Docker Compose orchestration.

---

## 1. Overview

The system decomposes the legacy monolith into **five independently deployable
services** behind a single **nginx API gateway**. Each service owns a bounded
slice of the domain (its own routes, controllers, validators and business
logic) but the services share one PostgreSQL instance so that cross-cutting
reports can still be produced with efficient SQL joins.

All five services are built from **one shared Docker image**; a container's
behaviour is selected at runtime by the `SERVICE` environment variable
(`auth | user | extinguisher | inspection | report`). Running the same image
with `SERVICE=all` collapses the system into a modular monolith for local
development (`npm start`).

---

## 2. Component diagram

```
                              ┌──────────────────────────────┐
        Browser / Frontend    │     Client (React SPA)        │
        (React + Axios)       └───────────────┬──────────────┘
                                              │ HTTPS / JSON
                                              │  Bearer <JWT>
                                              ▼
                              ┌──────────────────────────────┐
                              │      API GATEWAY (nginx)       │   :8080
                              │  routes /api/v1/* + /api-docs  │
                              └───┬───┬───┬───┬───┬────────────┘
            /auth ───────────────┘   │   │   │   └───────────── /reports
            /users ──────────────────┘   │   └───── /inspections, /maintenance
            /extinguishers ──────────────┘
                  │            │            │            │            │
          ┌───────▼──┐  ┌──────▼───┐  ┌─────▼─────┐ ┌────▼──────┐ ┌───▼──────┐
          │  auth    │  │  user    │  │extinguish.│ │inspection │ │ report   │
          │ :5001    │  │ :5002    │  │  :5003    │ │  :5004    │ │ :5005    │
          └───────┬──┘  └──────┬───┘  └─────┬─────┘ └────┬──────┘ └───┬──────┘
                  └─────────────┴────────────┴───────────┴────────────┘
                                              │  Sequelize ORM
                                              ▼
                              ┌──────────────────────────────┐
                              │   PostgreSQL (shared)         │   :5432
                              │   users, extinguishers,       │
                              │   inspections, maintenances   │
                              └──────────────────────────────┘
```

### Mermaid (renders on GitHub)

```mermaid
flowchart TD
    C[React SPA] -->|JSON + JWT| GW[nginx API Gateway :8080]
    GW -->|/api/v1/auth| A[auth-service :5001]
    GW -->|/api/v1/users| U[user-service :5002]
    GW -->|/api/v1/extinguishers| E[extinguisher-service :5003]
    GW -->|/api/v1/inspections, /maintenance| I[inspection-service :5004]
    GW -->|/api/v1/reports| R[report-service :5005]
    A --> DB[(PostgreSQL)]
    U --> DB
    E --> DB
    I --> DB
    R --> DB
```

---

## 3. Services and responsibilities

| # | Service | Port | Base path(s) | Responsibility |
|---|---------|------|--------------|----------------|
| 1 | **auth-service** | 5001 | `/api/v1/auth` | Registration, login, JWT issue/validate, self-service profile & password |
| 2 | **user-service** | 5002 | `/api/v1/users` | Admin user administration: list, role changes, deactivation |
| 3 | **extinguisher-service** | 5003 | `/api/v1/extinguishers` | Extinguisher registration, inventory, status, list/search/export |
| 4 | **inspection-service** | 5004 | `/api/v1/inspections`, `/api/v1/maintenance` | Inspection scheduling, completion, maintenance logging |
| 5 | **report-service** | 5005 | `/api/v1/reports` | Real-time inventory/inspection/compliance/maintenance reports + CSV/PDF export |

> The brief lists six logical services; **Inspection & Maintenance** are
> combined into one deployable unit because they share the same aggregate
> (an extinguisher's lifecycle), which keeps the transaction boundary clean.

---

## 4. Cross-cutting concerns

| Concern | Implementation |
|---------|----------------|
| **AuthN** | JWT (`jsonwebtoken`), HS256. Token payload `{ userId, role }`. |
| **AuthZ** | `verifyToken` + `authorise([roles])` middleware; RBAC for `admin / inspector / user`. |
| **Passwords** | `bcryptjs`, 10 salt rounds; never serialised (model `toJSON` strips it). |
| **Validation** | `express-validator` rule sets per route + central `validate` middleware → structured 400s. |
| **Security headers** | `helmet`; **CORS** via `cors`; **rate limiting** via `express-rate-limit` (100 req / 15 min). |
| **Logging** | Custom `utils/logger` (console + `logs/app.log`, `logs/error.log`); HTTP access logs via `morgan`. |
| **Errors** | `asyncHandler` wrapper + global Express error handler → `{ success, message }`. |
| **API docs** | `swagger-jsdoc` + `swagger-ui-express` at `/api-docs` (served through the gateway). |
| **Persistence** | Sequelize 6 + PostgreSQL; migrations & seeders via `sequelize-cli`. |

---

## 5. Request lifecycle (example: schedule an inspection)

1. React SPA sends `POST http://localhost:8080/api/v1/inspections` with
   `Authorization: Bearer <jwt>`.
2. **nginx** matches the `/api/v1/inspections` location → proxies to
   `inspection-service:5004`, preserving the full URI and headers.
3. **inspection-service**: `helmet` → `cors` → rate-limit → `morgan` →
   `verifyToken` (decodes JWT, sets `req.user`) → `authorise(['admin','inspector'])`
   → validator → controller → service → Sequelize → PostgreSQL.
4. Response bubbles back up through nginx to the client as JSON.

---

## 6. Scalability & high availability

- **Horizontal scale:** any hot service scales independently —
  `docker compose up --scale report-service=3`; nginx `upstream` load-balances.
- **Statelessness:** services hold no session state (JWT carries identity), so
  any replica can serve any request.
- **Health checks:** every service exposes `GET /health`; Compose healthchecks
  gate startup ordering and enable orchestrator restart policies.
- **Failure isolation:** a crash in `report-service` cannot take down auth or
  inspections — only reporting degrades.
- **Migration ordering:** a one-shot `migrate` job runs migrations + seed and
  must complete successfully before any service container starts.

---

## 7. Deployment topology (Docker Compose)

| Container | Image | Host port | Notes |
|-----------|-------|-----------|-------|
| `gateway` | nginx:1.27-alpine | **8080→80** | Single public entry point |
| `auth/user/extinguisher/inspection/report-service` | built from `./Dockerfile` | internal only | Same image, different `SERVICE`/`PORT` |
| `migrate` | built from `./Dockerfile` | — | Runs once: migrate + seed |
| `postgres` | postgres:16-alpine | **5433→5432** | Shared DB, named volume `pgdata` |

Bring the stack up:

```bash
docker compose up --build       # build + start everything
# Gateway:  http://localhost:8080
# Swagger:  http://localhost:8080/api-docs
```

Local (no Docker) modular-monolith mode:

```bash
npm run migrate && npm run seed && npm start   # SERVICE=all on :5000
```

---

## 8. Future hardening (out of current scope)

- Per-service databases + event-driven sync (true share-nothing microservices).
- Centralised log aggregation (ELK / Loki) and metrics (Prometheus/Grafana).
- TLS termination at the gateway; secrets via a vault rather than `.env`.
- CI/CD pipeline building and pushing the image per service tag.
