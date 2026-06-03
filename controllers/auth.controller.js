const authService  = require('../services/auth.service');
const asyncHandler = require('../utils/asyncHandler');

const register = asyncHandler(async (req, res) => {
  const user = await authService.register(req.body);
  res.status(201).json({ success: true, message: 'User registered successfully', data: user });
});

const login = asyncHandler(async (req, res) => {
  const result = await authService.login(req.body);
  res.status(200).json({ success: true, message: 'Login successful', data: result });
});

const getMe = asyncHandler(async (req, res) => {
  const user = await authService.getMe(req.user.userId);
  res.status(200).json({ success: true, data: user });
});

const updateProfile = asyncHandler(async (req, res) => {
  const user = await authService.updateProfile(req.user.userId, req.body);
  res.status(200).json({ success: true, message: 'Profile updated', data: user });
});

const changePassword = asyncHandler(async (req, res) => {
  const result = await authService.changePassword(req.user.userId, req.body);
  res.status(200).json({ success: true, message: result.message });
});

module.exports = { register, login, getMe, updateProfile, changePassword };
