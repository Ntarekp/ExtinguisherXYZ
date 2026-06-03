const { sequelize, Extinguisher } = require('../models');
const { QueryTypes, Op }          = require('sequelize');
const moment                      = require('moment');

// ── INVENTORY REPORTS ─────────────────────────────────────────

const getInventoryReport = async ({ period = 'all' } = {}) => {
  const rows = await sequelize.query(`
    SELECT
      COUNT(*) FILTER (WHERE status != 'DECOMMISSIONED')   AS "totalInStock",
      COUNT(*)                                              AS "total",
      COUNT(*) FILTER (WHERE status = 'ACTIVE')            AS "active",
      COUNT(*) FILTER (WHERE status = 'DECOMMISSIONED')    AS "decommissioned",
      COUNT(*) FILTER (WHERE status = 'EXPIRED')           AS "expired",
      COUNT(*) FILTER (WHERE status = 'UNDER_MAINTENANCE') AS "underMaintenance",
      COUNT(*) FILTER (WHERE status = 'DUE_FOR_INSPECTION')AS "dueForInspection",
      COUNT(*) FILTER (WHERE DATE("createdAt") = CURRENT_DATE) AS "newToday",
      COUNT(*) FILTER (WHERE DATE_TRUNC('month',"createdAt") = DATE_TRUNC('month',NOW())) AS "newThisMonth",
      COUNT(*) FILTER (WHERE DATE_TRUNC('year',"createdAt")  = DATE_TRUNC('year',NOW()))  AS "newThisYear"
    FROM extinguishers
  `, { type: QueryTypes.SELECT });

  const monthlyTrend = await sequelize.query(`
    SELECT
      TO_CHAR(DATE_TRUNC('month', "createdAt"), 'YYYY-MM') AS "label",
      COUNT(*) AS "registered",
      COUNT(*) FILTER (WHERE status != 'DECOMMISSIONED') AS "inStock"
    FROM extinguishers
    WHERE "createdAt" >= NOW() - INTERVAL '12 months'
    GROUP BY DATE_TRUNC('month', "createdAt")
    ORDER BY DATE_TRUNC('month', "createdAt") ASC
  `, { type: QueryTypes.SELECT });

  const dailyTrend = await sequelize.query(`
    SELECT
      TO_CHAR(DATE("createdAt"), 'YYYY-MM-DD') AS "label",
      COUNT(*) AS "registered"
    FROM extinguishers
    WHERE "createdAt" >= NOW() - INTERVAL '30 days'
    GROUP BY DATE("createdAt")
    ORDER BY DATE("createdAt") ASC
  `, { type: QueryTypes.SELECT });

  const yearlyTrend = await sequelize.query(`
    SELECT
      TO_CHAR(DATE_TRUNC('year', "createdAt"), 'YYYY') AS "label",
      COUNT(*) AS "registered"
    FROM extinguishers
    GROUP BY DATE_TRUNC('year', "createdAt")
    ORDER BY DATE_TRUNC('year', "createdAt") ASC
  `, { type: QueryTypes.SELECT });

  const inv = rows[0];
  const periodBreakdown = {
    daily:   { label: 'Today',     newRegistrations: Number(inv.newToday) || 0 },
    monthly: { label: 'This month', newRegistrations: Number(inv.newThisMonth) || 0 },
    yearly:  { label: 'This year',  newRegistrations: Number(inv.newThisYear) || 0 },
  };

  let activeTrend = monthlyTrend;
  if (period === 'day') activeTrend = dailyTrend;
  else if (period === 'year') activeTrend = yearlyTrend;

  return {
    generatedAt: new Date().toISOString(),
    period,
    inventory: inv,
    totalInStock: Number(inv.totalInStock) || 0,
    periodBreakdown,
    trends: {
      daily: dailyTrend,
      monthly: monthlyTrend,
      yearly: yearlyTrend,
    },
    activeTrend,
  };
};

// ── INSPECTION REPORTS ────────────────────────────────────────

const getInspectionReport = async () => {
  const rows = await sequelize.query(`
    SELECT
      COUNT(*)                                                AS "total",
      COUNT(*) FILTER (WHERE status = 'SCHEDULED')           AS "scheduled",
      COUNT(*) FILTER (WHERE status = 'IN_PROGRESS')         AS "inProgress",
      COUNT(*) FILTER (WHERE status = 'COMPLETED')           AS "completed",
      COUNT(*) FILTER (WHERE status = 'CANCELLED')           AS "cancelled",
      COUNT(*) FILTER (WHERE status = 'OVERDUE')             AS "overdue",
      COUNT(*) FILTER (WHERE status = 'SCHEDULED'
        AND "scheduledDate" >= CURRENT_DATE
        AND "scheduledDate" <= CURRENT_DATE + INTERVAL '7 days') AS "upcomingThisWeek",
      COUNT(*) FILTER (WHERE status = 'SCHEDULED'
        AND "scheduledDate" < CURRENT_DATE)                  AS "pastDue",
      COUNT(*) FILTER (WHERE outcome = 'PASS')               AS "passed",
      COUNT(*) FILTER (WHERE outcome = 'FAIL')               AS "failed",
      COUNT(*) FILTER (WHERE outcome = 'NEEDS_MAINTENANCE')  AS "needsMaintenance"
    FROM inspections
  `, { type: QueryTypes.SELECT });

  const byMonth = await sequelize.query(`
    SELECT
      TO_CHAR(DATE_TRUNC('month', COALESCE("completedAt", "scheduledDate")), 'YYYY-MM') AS "label",
      COUNT(*) FILTER (WHERE status = 'COMPLETED') AS "completed",
      COUNT(*) FILTER (WHERE outcome = 'PASS') AS "passed",
      COUNT(*) FILTER (WHERE outcome = 'FAIL') AS "failed"
    FROM inspections
    WHERE COALESCE("completedAt", "scheduledDate") >= NOW() - INTERVAL '12 months'
    GROUP BY 1
    ORDER BY 1 ASC
  `, { type: QueryTypes.SELECT });

  const recent = await sequelize.query(`
    SELECT
      i.id,
      i.status,
      i.outcome,
      i."scheduledDate",
      i."scheduledTime",
      i."completedAt",
      e."serialNumber",
      e.building,
      e.room,
      u."firstName" AS "inspectorFirstName",
      u."lastName" AS "inspectorLastName"
    FROM inspections i
    JOIN extinguishers e ON e.id = i."extinguisherId"
    LEFT JOIN users u ON u.id = i."inspectorId"
    ORDER BY i."scheduledDate" DESC, i.id DESC
    LIMIT 50
  `, { type: QueryTypes.SELECT });

  return {
    generatedAt: new Date().toISOString(),
    inspections: rows[0],
    trends: byMonth,
    recent,
  };
};

// ── EXTINGUISHER REPORT ───────────────────────────────────────

const getExtinguisherReport = async () => {
  const byStatus = await sequelize.query(`
    SELECT status, COUNT(*)::int AS count
    FROM extinguishers
    GROUP BY status
    ORDER BY count DESC
  `, { type: QueryTypes.SELECT });

  const byType = await sequelize.query(`
    SELECT type, COUNT(*)::int AS count
    FROM extinguishers
    WHERE status != 'DECOMMISSIONED'
    GROUP BY type
    ORDER BY count DESC
  `, { type: QueryTypes.SELECT });

  const byBuilding = await sequelize.query(`
    SELECT
      building,
      COUNT(*)::int AS total,
      COUNT(*) FILTER (WHERE status = 'ACTIVE')::int AS active,
      COUNT(*) FILTER (WHERE status = 'EXPIRED')::int AS expired
    FROM extinguishers
    WHERE status != 'DECOMMISSIONED'
    GROUP BY building
    ORDER BY total DESC
  `, { type: QueryTypes.SELECT });

  const extinguishers = await Extinguisher.findAll({
    where: { status: { [Op.ne]: 'DECOMMISSIONED' } },
    attributes: [
      'id', 'serialNumber', 'building', 'floor', 'room', 'type', 'size',
      'status', 'installationDate', 'expiryDate', 'lastInspectionDate',
    ],
    order: [['building', 'ASC'], ['serialNumber', 'ASC']],
    limit: 500,
  });

  return {
    generatedAt: new Date().toISOString(),
    summary: { byStatus, byType, byBuilding },
    extinguishers,
  };
};

// ── COMPLIANCE REPORTS ────────────────────────────────────────

const getComplianceReport = async () => {
  const overall = await sequelize.query(`
    SELECT
      COUNT(*)                                              AS "total",
      COUNT(*) FILTER (WHERE status = 'EXPIRED')           AS "expired",
      COUNT(*) FILTER (WHERE "expiryDate" BETWEEN CURRENT_DATE
        AND CURRENT_DATE + INTERVAL '30 days')             AS "expiringSoon30",
      COUNT(*) FILTER (WHERE "expiryDate" BETWEEN CURRENT_DATE
        AND CURRENT_DATE + INTERVAL '90 days')             AS "expiringSoon90",
      ROUND(
        COUNT(*) FILTER (WHERE status = 'ACTIVE') * 100.0
        / NULLIF(COUNT(*) FILTER (WHERE status != 'DECOMMISSIONED'), 0), 1
      )                                                     AS "compliancePercentage"
    FROM extinguishers
  `, { type: QueryTypes.SELECT });

  const byBuilding = await sequelize.query(`
    SELECT
      building,
      COUNT(*)                                              AS "total",
      COUNT(*) FILTER (WHERE status = 'ACTIVE')            AS "active",
      COUNT(*) FILTER (WHERE status = 'EXPIRED')           AS "expired",
      COUNT(*) FILTER (WHERE status = 'DUE_FOR_INSPECTION')AS "dueForInspection",
      ROUND(
        COUNT(*) FILTER (WHERE status = 'ACTIVE') * 100.0
        / NULLIF(COUNT(*) FILTER (WHERE status != 'DECOMMISSIONED'), 0), 1
      )                                                     AS "compliancePercentage"
    FROM extinguishers
    GROUP BY building
    ORDER BY "compliancePercentage" ASC NULLS LAST
  `, { type: QueryTypes.SELECT });

  return {
    generatedAt: new Date().toISOString(),
    overall:     overall[0],
    byBuilding,
  };
};

// ── MAINTENANCE REPORTS ───────────────────────────────────────

const getMaintenanceReport = async () => {
  const summary = await sequelize.query(`
    SELECT
      COUNT(*)                                              AS "total",
      COUNT(*) FILTER (WHERE DATE("maintenanceDate") = CURRENT_DATE) AS "today",
      COUNT(*) FILTER (WHERE DATE_TRUNC('month',"maintenanceDate") = DATE_TRUNC('month',NOW())) AS "thisMonth",
      COUNT(*) FILTER (WHERE DATE_TRUNC('year',"maintenanceDate") = DATE_TRUNC('year',NOW())) AS "thisYear",
      COUNT(DISTINCT "extinguisherId")                     AS "uniqueExtinguishers"
    FROM maintenances
  `, { type: QueryTypes.SELECT });

  const frequent = await sequelize.query(`
    SELECT
      e."serialNumber",
      e.building,
      e.room,
      COUNT(m.id) AS "maintenanceCount",
      MAX(m."maintenanceDate") AS "lastMaintenance"
    FROM maintenances m
    JOIN extinguishers e ON e.id = m."extinguisherId"
    GROUP BY e.id, e."serialNumber", e.building, e.room
    ORDER BY "maintenanceCount" DESC
    LIMIT 10
  `, { type: QueryTypes.SELECT });

  const history = await sequelize.query(`
    SELECT
      m.id,
      m."actionPerformed",
      m."maintenanceDate",
      m."issuesIdentified",
      m."correctiveMeasures",
      m.notes,
      e."serialNumber",
      e.building,
      e.room,
      u."firstName" AS "inspectorFirstName",
      u."lastName" AS "inspectorLastName"
    FROM maintenances m
    JOIN extinguishers e ON e.id = m."extinguisherId"
    LEFT JOIN users u ON u.id = m."inspectorId"
    ORDER BY m."maintenanceDate" DESC, m."createdAt" DESC
    LIMIT 100
  `, { type: QueryTypes.SELECT });

  const monthlyTrend = await sequelize.query(`
    SELECT
      TO_CHAR(DATE_TRUNC('month', "maintenanceDate"), 'YYYY-MM') AS "label",
      COUNT(*)::int AS "count"
    FROM maintenances
    WHERE "maintenanceDate" >= NOW() - INTERVAL '12 months'
    GROUP BY 1
    ORDER BY 1 ASC
  `, { type: QueryTypes.SELECT });

  return {
    generatedAt: new Date().toISOString(),
    summary:     summary[0],
    mostFrequent: frequent,
    history,
    trends: monthlyTrend,
  };
};

module.exports = {
  getInventoryReport,
  getInspectionReport,
  getExtinguisherReport,
  getComplianceReport,
  getMaintenanceReport,
};
