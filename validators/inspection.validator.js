const { body, param } = require('express-validator');

const createInspectionRules = [
  body('extinguisherId').notEmpty().withMessage('Extinguisher ID is required')
    .isInt({ min: 1 }).withMessage('Must be a valid integer'),

  body('inspectorId').optional()
    .isInt({ min: 1 }).withMessage('Must be a valid user ID'),

  body('scheduledDate').notEmpty().withMessage('Scheduled date is required')
    .isDate().withMessage('Must be valid date YYYY-MM-DD'),

  body('scheduledTime').optional()
    .matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/)
    .withMessage('Time must be HH:MM format'),

  body('notes').optional().isLength({ max: 1000 }),
];

const completeInspectionRules = [
  param('id').isInt({ min: 1 }).withMessage('Invalid inspection ID'),

  body('outcome').notEmpty().withMessage('Outcome is required')
    .isIn(['PASS','FAIL','NEEDS_MAINTENANCE'])
    .withMessage('Outcome must be PASS, FAIL, or NEEDS_MAINTENANCE'),

  body('notes').optional().isLength({ max: 1000 }),
];

module.exports = { createInspectionRules, completeInspectionRules };