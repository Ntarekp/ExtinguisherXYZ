const userService  = require('../services/user.service');
const asyncHandler = require('../utils/asyncHandler');

const getAllUsers = asyncHandler(async (req, res) => {
  const result = await userService.getAllUsers(req.query);
  res.status(200).json({ success: true, data: result });
});

const updateRole = asyncHandler(async (req, res) => {
  if (!req.body.role) return res.status(400).json({ success: false, message: 'Role is required' });
  const user = await userService.updateRole(req.params.id, req.body.role);
  res.status(200).json({ success: true, message: 'Role updated', data: user });
});

const deactivateUser = asyncHandler(async (req, res) => {
  if (parseInt(req.params.id) === req.user.userId)
    return res.status(400).json({ success: false, message: 'Cannot deactivate your own account' });
  const user = await userService.deactivateUser(req.params.id);
  res.status(200).json({ success: true, message: 'User deactivated', data: user });
});

const activateUser = asyncHandler(async (req, res) => {
  const user = await userService.activateUser(req.params.id);
  res.status(200).json({ success: true, message: 'User reactivated', data: user });
});

module.exports = { getAllUsers, updateRole, deactivateUser, activateUser };
