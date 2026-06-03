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
// ── SERVICE 1: Authentication Service ─────────────────────────
// Responsibility: user registration, login, JWT, session
// Port in full deployment: 5001
const authRoutes = require("./routes/auth.routes");
app.use("/api/v1/auth", authRoutes);

// ── SERVICE 2: User Management Service ────────────────────────
// Responsibility: user profiles, role management, admin operations
// Port in full deployment: 5002
const userRoutes = require("./routes/user.routes");
app.use("/api/v1/users", userRoutes);

// ── SERVICE 3: Fire Extinguisher Management Service ────────────
// Responsibility: extinguisher registration, inventory, status
// Port in full deployment: 5003
const extinguisherRoutes = require("./routes/extinguisher.routes");
app.use("/api/v1/extinguishers", extinguisherRoutes);

// ── SERVICE 4: Inspection & Maintenance Service ────────────────
// Responsibility: inspection scheduling, maintenance logging
// Port in full deployment: 5004
const inspectionRoutes = require("./routes/inspection.routes");
const maintenanceRoutes = require("./routes/maintenance.routes");
app.use("/api/v1/inspections", inspectionRoutes);
app.use("/api/v1/maintenance", maintenanceRoutes);

// ── SERVICE 5: Reporting Service ───────────────────────────────
// Responsibility: real-time reports, compliance, exports
// Port in full deployment: 5005
const reportRoutes = require("./routes/report.routes");
app.use("/api/v1/reports", reportRoutes);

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
