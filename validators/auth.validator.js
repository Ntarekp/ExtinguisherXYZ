const { body, param } = require('express-validator');

const registerRules = [
  body('firstName').trim().notEmpty().withMessage('First name is required')
    .isLength({ min: 2 }).withMessage('Min 2 characters'),
  body('lastName').trim().notEmpty().withMessage('Last name is required'),
  body('email').trim().isEmail().withMessage('Valid email required').normalizeEmail(),
  body('password').notEmpty().withMessage('Password required')
    .isLength({ min: 8 }).withMessage('Min 8 characters')
    .matches(/[A-Z]/).withMessage('Must contain uppercase')
    .matches(/[0-9]/).withMessage('Must contain a number'),
  body('role').notEmpty().withMessage('Role required')
    .isIn(['admin', 'inspector', 'user']).withMessage('Invalid role'),
  body('phone').optional().matches(/^\+?[\d\s\-()]{7,20}$/).withMessage('Invalid phone'),
];

const loginRules = [
  body('email').trim().isEmail().withMessage('Valid email required').normalizeEmail(),
  body('password').notEmpty().withMessage('Password required'),
];

module.exports = { registerRules, loginRules };
