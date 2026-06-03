const express    = require('express');
const router     = express.Router();
const controller = require('../controllers/user.controller');
const { verifyToken, authorise } = require('../middleware/auth');

/**
 * @swagger
 * tags:
 *   name: Users
 *   description: User management (admin only)
 */

/**
 * @swagger
 * /api/v1/users:
 *   get:
 *     summary: List all users (paginated)
 *     tags: [Users]
 *     responses:
 *       200: { description: User list }
 */
router.get('/',           verifyToken, authorise(['admin']), controller.getAllUsers);

/**
 * @swagger
 * /api/v1/users/{id}/role:
 *   put:
 *     summary: Update user role
 *     tags: [Users]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200: { description: Role updated }
 */
router.put('/:id/role',   verifyToken, authorise(['admin']), controller.updateRole);

/**
 * @swagger
 * /api/v1/users/{id}:
 *   delete:
 *     summary: Deactivate user
 *     tags: [Users]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200: { description: User deactivated }
 */
router.delete('/:id',     verifyToken, authorise(['admin']), controller.deactivateUser);

/**
 * @swagger
 * /api/v1/users/{id}/activate:
 *   patch:
 *     summary: Reactivate a suspended user
 *     tags: [Users]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200: { description: User reactivated }
 */
router.patch('/:id/activate', verifyToken, authorise(['admin']), controller.activateUser);

module.exports = router;
