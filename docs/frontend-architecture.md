# Frontend Architecture — TZW Fire Extinguisher Management System

**Recommended stack:** React 18 + Vite + React Router + Axios + TanStack Query
**Styling:** Tailwind CSS (responsive, accessible, modern)
**Talks to:** the API Gateway only — `http://localhost:8080/api/v1/*`

> The SPA consumes a **single base URL** (the gateway). It never addresses the
> five microservices directly, so the service split stays invisible to the
> client and can evolve without frontend changes.

---

## 1. Why this stack

| Choice | Reason |
|--------|--------|
| **React + Vite** | Fast dev server/HMR, simple build, allowed by the brief, large ecosystem. |
| **React Router** | Declarative routing + nested layouts + route guards for RBAC. |
| **TanStack Query** | Server-state caching, pagination, background refetch — ideal for the report/list-heavy UI. |
| **Axios** | Interceptors for attaching the JWT and handling 401 refresh/logout centrally. |
| **Tailwind CSS** | Utility-first responsive design; accessibility-friendly; fast to build mockups matching Figma. |
| **react-hook-form + zod** | Client-side validation mirroring the server's `express-validator` rules. |

---

## 2. Folder structure

```
frontend/
├── index.html
├── vite.config.js
├── .env                      # VITE_API_BASE_URL=http://localhost:8080/api/v1
├── src/
│   ├── main.jsx              # app bootstrap, providers (Query, Router, Auth)
│   ├── App.jsx               # route table
│   ├── api/
│   │   ├── client.js         # axios instance + JWT interceptor + 401 handler
│   │   ├── auth.api.js       # login, register, me, profile, change-password
│   │   ├── users.api.js
│   │   ├── extinguishers.api.js
│   │   ├── inspections.api.js
│   │   ├── maintenance.api.js
│   │   └── reports.api.js
│   ├── auth/
│   │   ├── AuthContext.jsx   # token + current user, login()/logout()
│   │   ├── useAuth.js
│   │   ├── ProtectedRoute.jsx
│   │   └── RoleRoute.jsx     # restricts by role(s)
│   ├── components/           # reusable UI (Button, Table, Pagination, Modal, Badge, StatCard…)
│   ├── layouts/
│   │   ├── AuthLayout.jsx    # centered card for login/register
│   │   └── DashboardLayout.jsx  # sidebar + topbar + <Outlet/>
│   ├── features/
│   │   ├── dashboard/        # overview + analytics widgets
│   │   ├── extinguishers/    # list, details, register, edit
│   │   ├── inspections/      # schedule, history
│   │   ├── maintenance/      # records
│   │   ├── reports/          # inventory, compliance, inspection, maintenance + export
│   │   └── users/            # admin user management
│   ├── hooks/                # useExtinguishers, usePagination, useDebounce…
│   ├── lib/                  # formatters, constants (enums mirrored from backend)
│   └── styles/
└── package.json
```

---

## 3. API layer & auth flow

**Axios client** (`src/api/client.js`):

```js
import axios from "axios";

const client = axios.create({ baseURL: import.meta.env.VITE_API_BASE_URL });

// Attach JWT to every request
client.interceptors.request.use((cfg) => {
  const token = localStorage.getItem("twz_token");
  if (token) cfg.headers.Authorization = `Bearer ${token}`;
  return cfg;
});

// On 401, clear session and bounce to /login
client.interceptors.response.use(
  (r) => r,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem("twz_token");
      window.location.assign("/login");
    }
    return Promise.reject(err);
  },
);

export default client;
```

**Auth flow**

1. `POST /auth/login` → `{ token, user, mustChangePassword }`.
2. Store token (in-memory + `localStorage`); hydrate `AuthContext` with `user`.
3. If `mustChangePassword`, force-redirect to the change-password screen.
4. `ProtectedRoute` blocks unauthenticated users; `RoleRoute` enforces RBAC,
   mirroring the backend `authorise([roles])` so the UI hides what the API forbids.
5. Logout clears the token and `AuthContext`.

> **Note:** the backend is currently stateless JWT (no refresh endpoint).
> The SPA treats a 401 as "session expired" → re-login. If a refresh-token
> endpoint is added later, swap the 401 handler for a silent-refresh attempt.

---

## 4. Screens → routes → API (maps the brief's required screens)

| Area | Route | Screen | API calls | Roles |
|------|-------|--------|-----------|-------|
| Auth | `/register` | Registration | `POST /auth/register` | public |
| Auth | `/login` | Login | `POST /auth/login` | public |
| Auth | `/forgot-password` | Password recovery | *(needs backend endpoint — see §7)* | public |
| Dashboard | `/` | Overview + stat widgets | `GET /reports/inventory`, `/reports/compliance` | all |
| Extinguishers | `/extinguishers` | List (paginate/search/filter/sort) | `GET /extinguishers` | all |
| Extinguishers | `/extinguishers/new` | Register | `POST /extinguishers` | admin, inspector |
| Extinguishers | `/extinguishers/:id` | Details | `GET /extinguishers/:id` | all |
| Extinguishers | `/extinguishers/:id/edit` | Update | `PUT /extinguishers/:id` | admin, inspector |
| Inspections | `/inspections/schedule` | Schedule inspection | `POST /inspections` | admin, inspector |
| Inspections | `/inspections` | Inspection history | `GET /inspections` | all |
| Maintenance | `/maintenance` | Maintenance records | `GET/POST /maintenance` | admin, inspector |
| Reports | `/reports/inventory` | Inventory report | `GET /reports/inventory` | all |
| Reports | `/reports/compliance` | Compliance report + export | `GET /reports/compliance`, `…/compliance/export?format=pdf\|csv` | all / export: admin,inspector |
| Reports | `/reports/inspections` | Inspection report | `GET /reports/inspections` | all |
| Reports | `/reports/maintenance` | Maintenance report | `GET /reports/maintenance` | all |
| Admin | `/users` | User management | `GET /users`, `PUT /users/:id/role`, `DELETE /users/:id` | admin |
| Profile | `/profile` | View/edit profile, change password | `GET /auth/me`, `PUT /auth/profile`, `PUT /auth/change-password` | all |

---

## 5. Shared domain enums (mirror the backend exactly)

```js
export const EXT_TYPES   = ["WATER", "CO2", "FOAM", "DRY_CHEMICAL"];
export const EXT_SIZES   = ["1.5lb", "5lb", "9lb", "12lb"];
export const EXT_STATUS  = ["ACTIVE","DUE_FOR_INSPECTION","UNDER_MAINTENANCE","EXPIRED","DECOMMISSIONED"];
export const INSP_STATUS = ["SCHEDULED","IN_PROGRESS","COMPLETED","OVERDUE","CANCELLED"];
export const ROLES       = ["admin", "inspector", "user"];
```

Keeping these in one `lib/constants.js` prevents the dropdowns from drifting
out of sync with the Sequelize ENUMs.

---

## 6. Cross-cutting frontend concerns

- **Responsive / mobile-first:** Tailwind breakpoints; sidebar collapses to a
  drawer on small screens; tables become stacked cards under `md`.
- **Accessibility:** semantic HTML, labelled inputs, focus-visible rings, ARIA
  on modals/menus, colour-contrast-safe status badges.
- **Pagination/search/filter/sort:** a reusable `<DataTable>` driving query
  params (`?page=&limit=&search=&sort=&status=`) consumed by the list endpoints.
- **Loading / error / empty states:** standardised via TanStack Query status.
- **Toasts:** success/error feedback from the `{ success, message }` envelope.
- **Exports:** report screens hit the `…/export` endpoints and download the
  returned CSV/PDF blob.

---

## 7. Backend gaps the frontend will surface (track these)

The "Password Recovery" screen and the optional "Deactivate own account" need
backend endpoints that **do not yet exist**:

- `POST /auth/forgot-password` (email a reset link/OTP — `utils/sendEmail` is ready)
- `POST /auth/reset-password`

Until those land, the recovery page should be built against a documented mock
and wired up once the endpoints are added.

---

## 8. Build & run

```bash
cd frontend
npm install
npm run dev        # Vite dev server, proxies to gateway
npm run build      # production bundle in dist/
```

Deployment options: serve `dist/` as static files behind the same nginx
gateway (add a `location /` root), or as a separate static container.
