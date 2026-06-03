const authService  = require('../services/auth.service');
const asyncHandler = require('../utils/asyncHandler');

const register = asyncHandler(async (req, res) => {
  const result = await authService.register(req.body);
  const message = result.emailSent
    ? 'User registered successfully. Welcome email sent.'
    : 'User registered. Welcome email was not sent — check SMTP configuration.';
  res.status(201).json({
    success: true,
    message,
    data: {
      user: result.user,
      emailSent: result.emailSent,
      emailError: result.emailError || undefined,
    },
  });
});

const login = asyncHandler(async (req, res) => {
  const result = await authService.login(req.body);
  res.status(200).json({ success: true, message: 'Login successful', data: result });
});

const forgotPassword = asyncHandler(async (req, res) => {
  const result = await authService.forgotPassword(req.body.email);
  res.status(200).json({ success: true, message: result.message });
});

const resetPassword = asyncHandler(async (req, res) => {
  const result = await authService.resetPassword(req.body);
  res.status(200).json({ success: true, message: result.message });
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

module.exports = {
  register,
  login,
  forgotPassword,
  resetPassword,
  getMe,
  updateProfile,
  changePassword,
};
