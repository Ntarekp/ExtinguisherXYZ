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
router.get('/inventory', verifyToken, controller.inventory);

/**
 * @swagger
 * /api/v1/reports/inspections:
 *   get:
 *     summary: Inspection report (pending, completed, overdue, upcoming, trends)
 *     tags: [Reports]
 *     responses:
 *       200: { description: Inspection report data }
 */
router.get('/inspections', verifyToken, controller.inspections);

/**
 * @swagger
 * /api/v1/reports/compliance:
 *   get:
 *     summary: Compliance report (expired, upcoming expirations, by building, %)
 *     tags: [Reports]
 *     responses:
 *       200: { description: Compliance report data }
 */
router.get('/compliance', verifyToken, controller.compliance);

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
router.get('/maintenance', verifyToken, controller.maintenance);

module.exports = router;
