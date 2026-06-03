const { body } = require('express-validator');

const passwordRules = (field, optional = false) => {
  const chain = optional
    ? body(field).optional()
    : body(field).notEmpty().withMessage('Password required');
  return chain
    .isLength({ min: 8 }).withMessage('Min 8 characters')
    .matches(/[A-Z]/).withMessage('Must contain uppercase')
    .matches(/[0-9]/).withMessage('Must contain a number');
};

const registerRules = [
  body('firstName').trim().notEmpty().withMessage('First name is required')
    .isLength({ min: 2 }).withMessage('Min 2 characters'),
  body('lastName').trim().notEmpty().withMessage('Last name is required'),
  body('email').trim().isEmail().withMessage('Valid email required').normalizeEmail(),
  passwordRules('password', true),
  body('role').notEmpty().withMessage('Role required')
    .isIn(['admin', 'inspector', 'user']).withMessage('Invalid role'),
  body('phone').optional().matches(/^\+?[\d\s\-()]{7,20}$/).withMessage('Invalid phone'),
  body('sendWelcomeEmail').optional().isBoolean(),
  body('mustChangePassword').optional().isBoolean(),
];

const loginRules = [
  body('email').trim().isEmail().withMessage('Valid email required').normalizeEmail(),
  body('password').notEmpty().withMessage('Password required'),
];

const forgotPasswordRules = [
  body('email').trim().isEmail().withMessage('Valid email required').normalizeEmail(),
];

const resetPasswordRules = [
  body('token').notEmpty().withMessage('Reset token is required'),
  passwordRules('newPassword'),
];

const profileUpdateRules = [
  body('firstName').trim().notEmpty().withMessage('First name is required')
    .isLength({ min: 2 }).withMessage('Min 2 characters'),
  body('lastName').trim().notEmpty().withMessage('Last name is required'),
  body('phone').optional().matches(/^\+?[\d\s\-()]{7,20}$/).withMessage('Invalid phone'),
  body('email').not().exists()
    .withMessage('Email cannot be changed via profile. Contact an administrator.'),
];

const changePasswordRules = [
  body('currentPassword').notEmpty().withMessage('Current password is required'),
  passwordRules('newPassword'),
];

module.exports = {
  registerRules,
  loginRules,
  forgotPasswordRules,
  resetPasswordRules,
  profileUpdateRules,
  changePasswordRules,
};
