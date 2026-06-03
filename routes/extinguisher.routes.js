const express    = require('express');
const router     = express.Router();
const controller = require('../controllers/extinguisher.controller');
const { verifyToken, authorise } = require('../middleware/auth');
const validate   = require('../utils/validate');
const {
  createExtinguisherRules,
  updateExtinguisherRules,
  listExtinguisherRules,
} = require('../validators/extinguisher.validator');

/**
 * @swagger
 * tags:
 *   name: Extinguishers
 *   description: Fire extinguisher management service
 */

/**
 * @swagger
 * /api/v1/extinguishers:
 *   post:
 *     summary: Register a new fire extinguisher (admin only)
 *     tags: [Extinguishers]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [serialNumber, building, floor, room, type, size, installationDate, expiryDate]
 *             properties:
 *               serialNumber:        { type: string, example: EXT-2024-001 }
 *               building:            { type: string, example: Tower A }
 *               floor:               { type: string, example: 3rd Floor }
 *               room:                { type: string, example: Server Room }
 *               locationDescription: { type: string, example: Near emergency exit }
 *               type:                { type: string, enum: [WATER, CO2, FOAM, DRY_CHEMICAL] }
 *               size:                { type: string, enum: ["1.5lb", "5lb", "9lb", "12lb"] }
 *               installationDate:    { type: string, format: date, example: "2024-01-15" }
 *               expiryDate:          { type: string, format: date, example: "2029-01-15" }
 *     responses:
 *       201: { description: Extinguisher registered }
 *       409: { description: Serial number already exists }
 */
router.post('/',
  verifyToken, authorise(['admin']),
  createExtinguisherRules, validate,
  controller.create
);

/**
 * @swagger
 * /api/v1/extinguishers/export:
 *   get:
 *     summary: Export extinguisher list as PDF or CSV
 *     tags: [Extinguishers]
 *     parameters:
 *       - in: query
 *         name: format
 *         schema: { type: string, enum: [pdf, csv], default: csv }
 *     responses:
 *       200: { description: File download }
 */
router.get('/export',
  verifyToken, authorise(['admin']),
  controller.exportList
);

/**
 * @swagger
 * /api/v1/extinguishers:
 *   get:
 *     summary: List all extinguishers with search, filter, sort and pagination
 *     tags: [Extinguishers]
 *     parameters:
 *       - in: query
 *         name: status
 *         schema: { type: string, enum: [ACTIVE, DUE_FOR_INSPECTION, UNDER_MAINTENANCE, EXPIRED, DECOMMISSIONED] }
 *       - in: query
 *         name: type
 *         schema: { type: string, enum: [WATER, CO2, FOAM, DRY_CHEMICAL] }
 *       - in: query
 *         name: building
 *         schema: { type: string }
 *       - in: query
 *         name: search
 *         schema: { type: string, description: "Search by serial number, building, room, or location" }
 *       - in: query
 *         name: sortBy
 *         schema: { type: string, enum: [createdAt, expiryDate, status, building, serialNumber] }
 *       - in: query
 *         name: sortOrder
 *         schema: { type: string, enum: [ASC, DESC], default: DESC }
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 10 }
 *     responses:
 *       200: { description: Paginated list }
 */
router.get('/',
  verifyToken, authorise(['admin','inspector','user']),
  listExtinguisherRules, validate,
  controller.getAll
);

/**
 * @swagger
 * /api/v1/extinguishers/{id}:
 *   get:
 *     summary: Get extinguisher details with recent inspections and maintenance
 *     tags: [Extinguishers]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200: { description: Extinguisher detail }
 *       404: { description: Not found }
 */
router.get('/:id',
  verifyToken, authorise(['admin','inspector','user']),
  controller.getOne
);

/**
 * @swagger
 * /api/v1/extinguishers/{id}:
 *   put:
 *     summary: Update extinguisher information (admin and inspector)
 *     tags: [Extinguishers]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200: { description: Updated }
 */
router.put('/:id',
  verifyToken, authorise(['admin','inspector']),
  updateExtinguisherRules, validate,
  controller.update
);

/**
 * @swagger
 * /api/v1/extinguishers/{id}:
 *   delete:
 *     summary: Decommission extinguisher (admin only)
 *     tags: [Extinguishers]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200: { description: Decommissioned }
 *       400: { description: Has pending inspections }
 */
router.delete('/:id',
  verifyToken, authorise(['admin']),
  controller.remove
);

module.exports = router;