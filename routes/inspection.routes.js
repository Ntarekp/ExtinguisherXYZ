const express    = require('express');
const router     = express.Router();
const controller = require('../controllers/inspection.controller');
const maintenanceController = require('../controllers/maintenance.controller');
const { verifyToken, authorise } = require('../middleware/auth');
const validate   = require('../utils/validate');
const asyncHandler = require('../utils/asyncHandler');
const { param } = require('express-validator');
const { Inspection } = require('../models');
const { createInspectionRules, completeInspectionRules } = require('../validators/inspection.validator');
const { createMaintenanceRules } = require('../validators/maintenance.validator');

const attachExtinguisherFromInspection = asyncHandler(async (req, res, next) => {
  const inspection = await Inspection.findByPk(req.params.id);
  if (!inspection) {
    return res.status(404).json({ success: false, message: 'Inspection not found' });
  }
  req.body.extinguisherId = inspection.extinguisherId;
  next();
});

/**
 * @swagger
 * tags:
 *   name: Inspections
 *   description: Inspection scheduling and management service
 */

/**
 * @swagger
 * /api/v1/inspections:
 *   post:
 *     summary: Schedule an inspection (admin and inspector)
 *     tags: [Inspections]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [extinguisherId, scheduledDate]
 *             properties:
 *               extinguisherId: { type: integer, example: 1 }
 *               inspectorId:    { type: integer, example: 2, description: Optional — assign later }
 *               scheduledDate:  { type: string, format: date, example: "2025-01-20" }
 *               scheduledTime:  { type: string, example: "09:00" }
 *               notes:          { type: string }
 *     responses:
 *       201: { description: Inspection scheduled }
 */
router.post('/',
  verifyToken, authorise(['admin', 'inspector', 'user']),
  createInspectionRules, validate,
  controller.schedule
);

/**
 * @swagger
 * /api/v1/inspections/{id}/complete:
 *   put:
 *     summary: Complete an inspection with outcome (inspector and admin)
 *     tags: [Inspections]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [outcome]
 *             properties:
 *               outcome: { type: string, enum: [PASS, FAIL, NEEDS_MAINTENANCE] }
 *               notes:   { type: string }
 *     responses:
 *       200: { description: Inspection completed — extinguisher status updated automatically }
 */
router.put('/:id/complete',
  verifyToken, authorise(['admin','inspector']),
  completeInspectionRules, validate,
  controller.complete
);

/**
 * @swagger
 * /api/v1/inspections/{id}/maintenance:
 *   post:
 *     summary: Log maintenance for the extinguisher linked to an inspection
 *     tags: [Inspections]
 */
router.post('/:id/maintenance',
  verifyToken, authorise(['admin', 'inspector']),
  param('id').isInt({ min: 1 }).withMessage('Invalid inspection ID'),
  attachExtinguisherFromInspection,
  createMaintenanceRules,
  validate,
  maintenanceController.log,
);

/**
 * @swagger
 * /api/v1/inspections:
 *   get:
 *     summary: List all inspections paginated
 *     tags: [Inspections]
 *     parameters:
 *       - in: query
 *         name: status
 *         schema: { type: string, enum: [SCHEDULED, IN_PROGRESS, COMPLETED, OVERDUE, CANCELLED] }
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
 *       200: { description: Paginated inspections }
 */
router.get('/',
  verifyToken, authorise(['admin','inspector','user']),
  controller.getAll
);

/**
 * @swagger
 * /api/v1/inspections/{id}:
 *   get:
 *     summary: Get inspection details
 *     tags: [Inspections]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200: { description: Inspection detail }
 *       404: { description: Not found }
 */
router.get('/:id',
  verifyToken, authorise(['admin','inspector','user']),
  controller.getOne
);

module.exports = router;