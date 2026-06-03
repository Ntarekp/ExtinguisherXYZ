// ═══════════════════════════════════════════════════════════════
// MICROSERVICES ARCHITECTURE
// Each block below represents an independent microservice.
// In production these would run as separate Node.js processes
// on separate ports behind a load balancer.
// This implementation uses a structured monolith with clear
// service boundaries — each service owns its models, validators,
// controllers, and business logic independently.
// ═══════════════════════════════════════════════════════════════
require("dotenv").config();
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const rateLimit = require("express-rate-limit");
const swaggerUi = require("swagger-ui-express");
const swaggerSpec = require("./config/swagger");
const logger = require("./utils/logger");

const app = express();

app.use(helmet());
app.use(cors());
app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 100,
    message: { success: false, message: "Too many requests. Try again later." },
  }),
);
app.use(express.json({ limit: "10kb" }));
app.use(
  morgan("combined", {
    stream: { write: (msg) => logger.http(msg.trim()) },
  }),
);

// Swagger
app.use(
  "/api-docs",
  swaggerUi.serve,
  swaggerUi.setup(swaggerSpec, {
    customSiteTitle: "TZW Fire Extinguisher API",
    customCss: ".swagger-ui .topbar { background-color: #cc2200; }",
    swaggerOptions: { persistAuthorization: true },
  }),
);
app.get("/api-docs.json", (req, res) => res.json(swaggerSpec));

// ═══════════════════════════════════════════════════════════════
// SERVICE SELECTION
// Each microservice container runs this same image but sets SERVICE
// to mount ONLY its own routes (auth | user | extinguisher |
// inspection | report). SERVICE=all (default) runs every route in a
// single process — used for local `npm start` and the monolith dev mode.
// An nginx API gateway fans /api/v1/* out to the right container.
// ═══════════════════════════════════════════════════════════════
const SERVICE = (process.env.SERVICE || "all").toLowerCase();
const enabled = (name) => SERVICE === "all" || SERVICE === name;

// Health/identity endpoint — used by Docker healthchecks and the gateway.
app.get("/health", (req, res) =>
  res.json({ success: true, service: SERVICE, status: "UP", uptime: process.uptime() }),
);
app.get("/", (req, res) =>
  res.json({ success: true, message: "TZW Fire Extinguisher API", service: SERVICE, docs: "/api-docs" }),
);

// ── SERVICE 1: Authentication Service (port 5001) ─────────────
if (enabled("auth")) {
  app.use("/api/v1/auth", require("./routes/auth.routes"));
}

// ── SERVICE 2: User Management Service (port 5002) ────────────
if (enabled("user")) {
  app.use("/api/v1/users", require("./routes/user.routes"));
}

// ── SERVICE 3: Fire Extinguisher Management Service (port 5003)
if (enabled("extinguisher")) {
  app.use("/api/v1/extinguishers", require("./routes/extinguisher.routes"));
}

// ── SERVICE 4: Inspection & Maintenance Service (port 5004) ───
if (enabled("inspection")) {
  app.use("/api/v1/inspections", require("./routes/inspection.routes"));
  app.use("/api/v1/maintenance", require("./routes/maintenance.routes"));
}

// ── SERVICE 5: Reporting Service (port 5005) ──────────────────
if (enabled("report")) {
  app.use("/api/v1/reports", require("./routes/report.routes"));
}

// ── SERVICE 6: Notification Service (port 5006) — email + cron ─
if (enabled("notification")) {
  app.use("/api/v1/notifications", require("./routes/notification.routes"));
}

logger.info(`Service boundary active: SERVICE=${SERVICE}`);

// 404
app.use((req, res) => {
  logger.warn(`404: ${req.method} ${req.originalUrl}`);
  res
    .status(404)
    .json({ success: false, message: `Route ${req.originalUrl} not found` });
});

// Global error handler
app.use((err, req, res, next) => {
  logger.error(`${err.status || 500} — ${err.message}`);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || "Internal server error",
  });
});

module.exports = app;
