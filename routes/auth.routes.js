const express    = require('express');
const router     = express.Router();
const controller = require('../controllers/auth.controller');
const { verifyToken, authorise } = require('../middleware/auth');
const {
  registerRules,
  loginRules,
  forgotPasswordRules,
  resetPasswordRules,
  profileUpdateRules,
  changePasswordRules,
} = require('../validators/auth.validator');
const validate = require('../utils/validate');

/**
 * @swagger
 * tags:
 *   name: Auth
 *   description: Authentication, registration and self-service profile
 */

/**
 * @swagger
 * /api/v1/auth/register:
 *   post:
 *     summary: Register a new user
 *     tags: [Auth]
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [firstName, lastName, email, password, role]
 *             properties:
 *               firstName: { type: string, example: Jane }
 *               lastName:  { type: string, example: Doe }
 *               email:     { type: string, example: jane@example.com }
 *               password:  { type: string, description: Min 8 chars, 1 uppercase, 1 number }
 *               role:      { type: string, enum: [admin, inspector, user] }
 *               phone:     { type: string }
 *     responses:
 *       201: { description: User registered successfully }
 *       409: { description: Email already exists }
 */
router.post(
  '/register',
  verifyToken,
  authorise(['admin']),
  registerRules,
  validate,
  controller.register,
);

/**
 * @swagger
 * /api/v1/auth/login:
 *   post:
 *     summary: Log in and receive a JWT
 *     tags: [Auth]
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email:    { type: string, example: kpntare@gmail.com }
 *               password: { type: string, example: Admin@1234 }
 *     responses:
 *       200: { description: Login successful, returns token }
 *       401: { description: Invalid credentials }
 */
router.post('/login', loginRules, validate, controller.login);

/**
 * @swagger
 * /api/v1/auth/forgot-password:
 *   post:
 *     summary: Request a password reset email
 *     tags: [Auth]
 *     security: []
 */
router.post('/forgot-password', forgotPasswordRules, validate, controller.forgotPassword);

/**
 * @swagger
 * /api/v1/auth/reset-password:
 *   post:
 *     summary: Reset password using token from email
 *     tags: [Auth]
 *     security: []
 */
router.post('/reset-password', resetPasswordRules, validate, controller.resetPassword);

/**
 * @swagger
 * /api/v1/auth/me:
 *   get:
 *     summary: Get the currently authenticated user
 *     tags: [Auth]
 *     responses:
 *       200: { description: Current user profile }
 *       401: { description: No or invalid token }
 */
router.get('/me', verifyToken, controller.getMe);

/**
 * @swagger
 * /api/v1/auth/profile:
 *   put:
 *     summary: Update own profile
 *     tags: [Auth]
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               firstName: { type: string }
 *               lastName:  { type: string }
 *               phone:     { type: string }
 *     responses:
 *       200: { description: Profile updated }
 */
router.put('/profile', verifyToken, profileUpdateRules, validate, controller.updateProfile);

/**
 * @swagger
 * /api/v1/auth/change-password:
 *   put:
 *     summary: Change own password
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [currentPassword, newPassword]
 *             properties:
 *               currentPassword: { type: string }
 *               newPassword:     { type: string, description: Min 8 chars, uppercase, number }
 *     responses:
 *       200: { description: Password changed }
 *       401: { description: Current password incorrect }
 */
router.put('/change-password', verifyToken, changePasswordRules, validate, controller.changePassword);

module.exports = router;
