const { sequelize, Extinguisher } = require('../models');
const { QueryTypes, Op }          = require('sequelize');
const moment                      = require('moment');

// ── INVENTORY REPORTS ─────────────────────────────────────────

const getInventoryReport = async ({ period = 'all', year, month } = {}) => {
  const today    = moment().format('YYYY-MM-DD');
  const rows     = await sequelize.query(`
    SELECT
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

  return {
    generatedAt: new Date().toISOString(),
    inventory:   rows[0],
  };
};

// ── INSPECTION REPORTS ────────────────────────────────────────

const getInspectionReport = async () => {
  const today = moment().format('YYYY-MM-DD');
  const rows  = await sequelize.query(`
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

  return {
    generatedAt: new Date().toISOString(),
    inspections: rows[0],
  };
};

// ── COMPLIANCE REPORTS ────────────────────────────────────────

const getComplianceReport = async () => {
  const today = moment().format('YYYY-MM-DD');

  // Overall compliance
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

  // By building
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
      COUNT(*) FILTER (WHERE DATE("createdAt") = CURRENT_DATE) AS "today",
      COUNT(*) FILTER (WHERE DATE_TRUNC('month',"createdAt") = DATE_TRUNC('month',NOW())) AS "thisMonth",
      COUNT(DISTINCT "extinguisherId")                     AS "uniqueExtinguishers"
    FROM maintenances
  `, { type: QueryTypes.SELECT });

  // Most maintained extinguishers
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

  return {
    generatedAt: new Date().toISOString(),
    summary:     summary[0],
    mostFrequent: frequent,
  };
};

module.exports = {
  getInventoryReport,
  getInspectionReport,
  getComplianceReport,
  getMaintenanceReport,
};