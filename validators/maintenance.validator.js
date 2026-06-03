const { body, param } = require('express-validator');

const createMaintenanceRules = [
  body('extinguisherId').notEmpty().withMessage('Extinguisher ID is required')
    .isInt({ min: 1 }),

  body('actionPerformed').trim().notEmpty()
    .withMessage('Action performed is required'),

  body('maintenanceDate').notEmpty().withMessage('Maintenance date is required')
    .isDate().withMessage('Must be valid date YYYY-MM-DD'),

  body('issuesIdentified').optional(),
  body('correctiveMeasures').optional(),
  body('notes').optional().isLength({ max: 1000 }),
];

module.exports = { createMaintenanceRules };