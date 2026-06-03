const express    = require('express');
const router     = express.Router();
const controller = require('../controllers/maintenance.controller');
const { verifyToken, authorise } = require('../middleware/auth');
const validate   = require('../utils/validate');
const { createMaintenanceRules } = require('../validators/maintenance.validator');

/**
 * @swagger
 * tags:
 *   name: Maintenance
 *   description: Maintenance logging service
 */

/**
 * @swagger
 * /api/v1/maintenance:
 *   post:
 *     summary: Log a maintenance activity (inspector and admin)
 *     tags: [Maintenance]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [extinguisherId, actionPerformed, maintenanceDate]
 *             properties:
 *               extinguisherId:     { type: integer, example: 1 }
 *               actionPerformed:    { type: string, example: Replaced pressure gauge }
 *               maintenanceDate:    { type: string, format: date, example: "2025-01-15" }
 *               issuesIdentified:   { type: string }
 *               correctiveMeasures: { type: string }
 *               notes:              { type: string }
 *     responses:
 *       201: { description: Maintenance logged }
 */
router.post('/',
  verifyToken, authorise(['admin','inspector']),
  createMaintenanceRules, validate,
  controller.log
);

/**
 * @swagger
 * /api/v1/maintenance:
 *   get:
 *     summary: List all maintenance records paginated
 *     tags: [Maintenance]
 *     parameters:
 *       - in: query
 *         name: extinguisherId
 *         schema: { type: integer }
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 10 }
 *     responses:
 *       200: { description: Paginated records }
 */
router.get('/',
  verifyToken, authorise(['admin','inspector','user']),
  controller.getAll
);

/**
 * @swagger
 * /api/v1/maintenance/{id}:
 *   get:
 *     summary: Get maintenance record by ID
 *     tags: [Maintenance]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200: { description: Record detail }
 */
router.get('/:id',
  verifyToken, authorise(['admin','inspector','user']),
  controller.getOne
);

module.exports = router;