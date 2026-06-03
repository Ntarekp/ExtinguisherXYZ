const express    = require('express');
const router     = express.Router();
const controller = require('../controllers/report.controller');
const { verifyToken, authorise } = require('../middleware/auth');

/**
 * @swagger
 * tags:
 *   name: Reports
 *   description: Real-time inventory, inspection, compliance and maintenance reports
 */

/**
 * @swagger
 * /api/v1/reports/inventory:
 *   get:
 *     summary: Inventory report (totals, active, new, daily/monthly/yearly)
 *     tags: [Reports]
 *     responses:
 *       200: { description: Inventory report data }
 */
router.get('/inventory', verifyToken, authorise(['admin', 'inspector']), controller.inventory);

/**
 * @swagger
 * /api/v1/reports/inventory/export:
 *   get:
 *     summary: Export inventory report as CSV or PDF
 *     tags: [Reports]
 */
router.get('/inventory/export', verifyToken, authorise(['admin', 'inspector']), controller.exportInventory);

/**
 * @swagger
 * /api/v1/reports/inspections:
 *   get:
 *     summary: Inspection report (pending, completed, overdue, upcoming, trends)
 *     tags: [Reports]
 *     responses:
 *       200: { description: Inspection report data }
 */
router.get('/inspections', verifyToken, authorise(['admin', 'inspector']), controller.inspections);

/**
 * @swagger
 * /api/v1/reports/inspections/export:
 *   get:
 *     summary: Export inspection status report as CSV or PDF
 *     tags: [Reports]
 */
router.get('/inspections/export', verifyToken, authorise(['admin', 'inspector']), controller.exportInspections);

/**
 * @swagger
 * /api/v1/reports/extinguishers:
 *   get:
 *     summary: Extinguisher report (by status, type, building, asset list)
 *     tags: [Reports]
 */
router.get('/extinguishers', verifyToken, authorise(['admin', 'inspector']), controller.extinguishers);

/**
 * @swagger
 * /api/v1/reports/extinguishers/export:
 *   get:
 *     summary: Export extinguisher asset register as CSV or PDF
 *     tags: [Reports]
 */
router.get('/extinguishers/export', verifyToken, authorise(['admin', 'inspector']), controller.exportExtinguishersReport);

/**
 * @swagger
 * /api/v1/reports/compliance:
 *   get:
 *     summary: Compliance report (expired, upcoming expirations, by building, %)
 *     tags: [Reports]
 *     responses:
 *       200: { description: Compliance report data }
 */
router.get('/compliance', verifyToken, authorise(['admin', 'inspector']), controller.compliance);

/**
 * @swagger
 * /api/v1/reports/compliance/export:
 *   get:
 *     summary: Export the compliance report as CSV or PDF
 *     tags: [Reports]
 *     parameters:
 *       - in: query
 *         name: format
 *         schema: { type: string, enum: [csv, pdf], default: csv }
 *     responses:
 *       200: { description: File download (text/csv or application/pdf) }
 */
router.get('/compliance/export', verifyToken, authorise(['admin', 'inspector']), controller.exportCompliance);

/**
 * @swagger
 * /api/v1/reports/maintenance:
 *   get:
 *     summary: Maintenance report (history, frequency, recent, trends)
 *     tags: [Reports]
 *     responses:
 *       200: { description: Maintenance report data }
 */
router.get('/maintenance', verifyToken, authorise(['admin', 'inspector']), controller.maintenance);

/**
 * @swagger
 * /api/v1/reports/maintenance/export:
 *   get:
 *     summary: Export maintenance history as CSV or PDF
 *     tags: [Reports]
 */
router.get('/maintenance/export', verifyToken, authorise(['admin', 'inspector']), controller.exportMaintenance);

module.exports = router;
