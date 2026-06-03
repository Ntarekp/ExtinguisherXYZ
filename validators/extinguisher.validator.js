const { body, param, query } = require('express-validator');

const VALID_TYPES   = ['WATER','CO2','FOAM','DRY_CHEMICAL'];
const VALID_SIZES   = ['1.5lb','5lb','9lb','12lb'];
const VALID_STATUSES = ['ACTIVE','DUE_FOR_INSPECTION','UNDER_MAINTENANCE','EXPIRED','DECOMMISSIONED'];

const createExtinguisherRules = [
  body('serialNumber').trim().notEmpty().withMessage('Serial number is required')
    .isLength({ max: 100 }).withMessage('Serial number max 100 characters'),

  body('building').trim().notEmpty().withMessage('Building is required'),
  body('floor').trim().notEmpty().withMessage('Floor is required'),
  body('room').trim().notEmpty().withMessage('Room is required'),

  body('type').notEmpty().withMessage('Type is required')
    .isIn(VALID_TYPES).withMessage(`Type must be one of: ${VALID_TYPES.join(', ')}`),

  body('size').notEmpty().withMessage('Size is required')
    .isIn(VALID_SIZES).withMessage(`Size must be one of: ${VALID_SIZES.join(', ')}`),

  body('installationDate').notEmpty().withMessage('Installation date is required')
    .isDate().withMessage('Must be valid date YYYY-MM-DD')
    .custom(v => {
      if (new Date(v) > new Date()) throw new Error('Installation date cannot be in the future');
      return true;
    }),

  body('expiryDate').notEmpty().withMessage('Expiry date is required')
    .isDate().withMessage('Must be valid date YYYY-MM-DD')
    .custom((v, { req }) => {
      if (new Date(v) <= new Date(req.body.installationDate))
        throw new Error('Expiry date must be after installation date');
      return true;
    }),
];

const updateExtinguisherRules = [
  param('id').isInt({ min: 1 }).withMessage('Invalid extinguisher ID'),

  body('serialNumber').not().exists()
    .withMessage('Serial number cannot be changed after registration'),

  body('building').optional().trim().notEmpty(),
  body('floor').optional().trim().notEmpty(),
  body('room').optional().trim().notEmpty(),
  body('locationDescription').optional().trim(),

  body('type').optional().isIn(VALID_TYPES)
    .withMessage(`Type must be one of: ${VALID_TYPES.join(', ')}`),

  body('size').optional().isIn(VALID_SIZES)
    .withMessage(`Size must be one of: ${VALID_SIZES.join(', ')}`),

  body('installationDate').optional().isDate().withMessage('Must be valid date YYYY-MM-DD'),
  body('expiryDate').optional().isDate().withMessage('Must be valid date YYYY-MM-DD'),
  body('lastInspectionDate').optional().isDate(),

  body('status').optional().isIn(VALID_STATUSES)
    .withMessage(`Status must be one of: ${VALID_STATUSES.join(', ')}`),
];

const listExtinguisherRules = [
  query('status').optional().isIn(VALID_STATUSES)
    .withMessage('Invalid status filter'),
  query('type').optional().isIn(VALID_TYPES)
    .withMessage('Invalid type filter'),
  query('building').optional().isString(),
  query('sortBy').optional()
    .isIn(['createdAt','expiryDate','status','building'])
    .withMessage('Invalid sort field'),
  query('sortOrder').optional().isIn(['ASC','DESC'])
    .withMessage('Sort order must be ASC or DESC'),
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
];

module.exports = { createExtinguisherRules, updateExtinguisherRules, listExtinguisherRules };