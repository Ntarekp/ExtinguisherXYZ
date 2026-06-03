# Activity 5 — API testing, documentation & deployment

## 1. REST API documentation

| Resource | URL | Purpose |
|----------|-----|---------|
| **Swagger UI** | http://localhost:8080/api-docs | Interactive docs — try every endpoint with JWT |
| **OpenAPI JSON** | http://localhost:8080/api-docs.json | Machine-readable spec for Postman/import |
| **Runbook** | [HOW-TO-RUN.md](./HOW-TO-RUN.md) | Docker, local dev, 60-second demo script |
| **Architecture** | [system-architecture.md](./system-architecture.md) | Microservices, gateway, ports |
| **DB schema** | [database.dbml](./database.dbml) | Tables and relationships |
| **Postman** | [postman/TZW-API.postman_collection.json](./postman/TZW-API.postman_collection.json) | Importable collection |

All route files under `routes/` include `@swagger` JSDoc blocks consumed by `config/swagger.js`.

---

## 2. Automated API testing (Jest + Supertest)

```bash
cd twz-ltd
npm install
# Ensure DB is up and seeded (Docker or local):
npm run migrate
npm run seed

npm test          # full suite + coverage
npm run test:api    # API integration tests only
```

Tests live in `tests/api.test.js` and cover:

- `GET /health`, `GET /api-docs.json`
- `POST /auth/login` (invalid credentials)
- Authenticated flows (when DB + admin login work):
  - Profile, extinguishers list, all report endpoints
  - CSV exports: compliance, inventory, extinguisher list

Override credentials with env:

```env
TEST_ADMIN_EMAIL=kpntare@gmail.com
TEST_ADMIN_PASSWORD=Admin@1234
```

If PostgreSQL is not reachable, public tests still run; authenticated tests skip with a console warning.

---

## 3. Database export

Full PostgreSQL backup to `twz-ltd/exports/` (gitignored):

```bash
# Node (cross-platform) — requires pg_dump on PATH
npm run db:export

# Windows PowerShell
.\scripts\export-database.ps1
```

**Docker Postgres** uses host port **5433** — set before export:

```powershell
$env:DB_PORT="5433"
$env:DB_HOST="localhost"
npm run db:export
```

Restore example:

```bash
psql -h localhost -p 5433 -U postgres -d twz_extinguisher_db -f exports/twz_....sql
```

Schema is also versioned in `migrations/` and diagrammed in `docs/database.dbml`.

---

## 4. CSV / PDF export — backend

| Export | Endpoint | Roles |
|--------|----------|-------|
| Extinguisher inventory list | `GET /api/v1/extinguishers/export?format=csv\|pdf` | admin |
| Inventory report | `GET /api/v1/reports/inventory/export?format=csv\|pdf` | admin, inspector |
| Inspection status report | `GET /api/v1/reports/inspections/export?format=csv\|pdf` | admin, inspector |
| Extinguisher asset report | `GET /api/v1/reports/extinguishers/export?format=csv\|pdf` | admin, inspector |
| Compliance by building | `GET /api/v1/reports/compliance/export?format=csv\|pdf` | admin, inspector |
| Maintenance history | `GET /api/v1/reports/maintenance/export?format=csv\|pdf` | admin, inspector |

Implementation: `utils/exportCsv.js`, `utils/exportPdf.js`.

---

## 5. CSV export — frontend

The **Reports** screen (admin / inspector) downloads CSV via the endpoints above (per tab).

**Equipment** view: admins can export the full extinguisher list from Reports → Extinguishers → “Full list CSV (API)”.

---

## 6. Deployment (Docker)

```bash
docker compose up --build -d
docker compose ps
curl http://localhost:8080/health
```

| Service | Port (internal) | Host |
|---------|-----------------|------|
| Gateway | 80 | **8080** |
| PostgreSQL | 5432 | **5433** |
| auth / user / extinguisher / inspection / report / notification | 5001–5006 | internal only |

Production checklist:

1. Set strong `JWT_SECRET` and DB passwords in `.env`
2. Configure `EMAIL_*` and `FRONTEND_URL`
3. Run `docker compose up --build`
4. Verify Swagger + `npm test` against staging DB
5. Schedule `npm run db:export` for backups

---

## Activity 5 checklist

| Requirement | Status |
|-------------|--------|
| REST APIs tested (automated) | ✅ Jest + Supertest (`npm test`) |
| APIs documented clearly | ✅ Swagger UI + runbooks + Postman |
| Database export | ✅ `npm run db:export` + `scripts/export-database.ps1` |
| Backend CSV exports | ✅ Extinguishers + all report types |
| Frontend CSV downloads | ✅ Reports UI + API client helpers |
