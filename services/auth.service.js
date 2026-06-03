const crypto = require('crypto');
const jwt    = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { User } = require('../models');
const logger   = require('../utils/logger');
const {
  sendWelcomeEmail,
  sendPasswordResetEmail,
  hasEmailConfig,
} = require('../utils/sendEmail');

const signToken = (user, expiresIn) =>
  jwt.sign(
    { userId: user.id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: expiresIn || `${process.env.JWT_EXPIRES_IN || 24}h` },
  );

/** Meets register validator: 8+ chars, uppercase, number */
const generateTempPassword = () => {
  const chunk = crypto.randomBytes(3).toString('hex');
  return `Twz@${chunk}A1`;
};

const register = async (data) => {
  const { firstName, lastName, role, phone } = data;
  const email = String(data.email).trim().toLowerCase();

  const existing = await User.findOne({ where: { email } });
  if (existing) {
    const err = new Error('A user with this email already exists');
    err.status = 409;
    throw err;
  }

  const plainPassword = data.password || generateTempPassword();
  const provisionedPassword = !data.password;

  const hashed = await bcrypt.hash(plainPassword, 10);
  const user = await User.create({
    firstName,
    lastName,
    email,
    password: hashed,
    role: role || 'user',
    phone: phone || null,
    mustChangePassword: provisionedPassword || Boolean(data.mustChangePassword),
  });

  let emailSent = false;
  let emailError = null;

  if (data.sendWelcomeEmail !== false) {
    try {
      await sendWelcomeEmail({
        firstName: user.firstName,
        email: user.email,
        tempPassword: plainPassword,
        role: user.role,
      });
      emailSent = true;
      logger.info(`Welcome email sent to ${email}`);
    } catch (err) {
      emailError = err.message;
      logger.warn(`Welcome email failed for ${email}: ${err.message}`);
    }
  }

  logger.info(`New user registered: ${email} (${user.role})`);
  return { user, emailSent, emailError };
};

const login = async ({ email, password }) => {
  const normalizedEmail = String(email).trim().toLowerCase();
  const user = await User.findOne({ where: { email: normalizedEmail } });
  if (!user) {
    const err = new Error('Invalid email or password');
    err.status = 401;
    throw err;
  }

  const match = await bcrypt.compare(password, user.password);
  if (!match) {
    const err = new Error('Invalid email or password');
    err.status = 401;
    throw err;
  }

  if (user.status === 'SUSPENDED') {
    const err = new Error('Account is suspended. Contact an administrator.');
    err.status = 403;
    throw err;
  }

  const token = signToken(user);
  logger.info(`Login successful: ${email}`);
  return {
    token,
    user,
    mustChangePassword: user.mustChangePassword,
  };
};

const forgotPassword = async (email) => {
  const normalizedEmail = String(email).trim().toLowerCase();
  const user = await User.findOne({ where: { email: normalizedEmail } });

  // Always return success to avoid email enumeration
  const generic = {
    message: 'If an account exists for that email, a reset link has been sent.',
  };

  if (!user || user.status === 'SUSPENDED') {
    return generic;
  }

  if (!hasEmailConfig) {
    const err = new Error('Email service is not configured on the server.');
    err.status = 503;
    throw err;
  }

  const resetToken = jwt.sign(
    { userId: user.id, purpose: 'password_reset' },
    process.env.JWT_SECRET,
    { expiresIn: '1h' },
  );

  const base =
    process.env.FRONTEND_URL ||
    process.env.APP_URL ||
    'http://localhost:3000';
  const resetUrl = `${base.replace(/\/$/, '')}/reset-password?resetToken=${resetToken}`;

  await sendPasswordResetEmail({
    firstName: user.firstName,
    email: user.email,
    resetUrl,
  });

  logger.info(`Password reset email sent to ${user.email}`);
  return generic;
};

const resetPassword = async ({ token, newPassword }) => {
  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    const err = new Error('Invalid or expired reset token');
    err.status = 400;
    throw err;
  }

  if (payload.purpose !== 'password_reset') {
    const err = new Error('Invalid reset token');
    err.status = 400;
    throw err;
  }

  const user = await User.findByPk(payload.userId);
  if (!user) {
    const err = new Error('User not found');
    err.status = 404;
    throw err;
  }

  user.password = await bcrypt.hash(newPassword, 10);
  user.mustChangePassword = false;
  await user.save();

  logger.info(`Password reset completed for user ${user.id}`);
  return { message: 'Password reset successful. You can now log in.' };
};

const getMe = async (userId) => {
  const user = await User.findByPk(userId);
  if (!user) {
    const err = new Error('User not found');
    err.status = 404;
    throw err;
  }
  return user;
};

const updateProfile = async (userId, updates) => {
  const user = await User.findByPk(userId);
  if (!user) {
    const err = new Error('User not found');
    err.status = 404;
    throw err;
  }

  const allowed = ['firstName', 'lastName', 'phone'];
  allowed.forEach((f) => {
    if (updates[f] !== undefined) user[f] = updates[f];
  });
  await user.save();
  logger.info(`Profile updated for user ${userId}`);
  return user;
};

const changePassword = async (userId, { currentPassword, newPassword }) => {
  const user = await User.findByPk(userId);
  if (!user) {
    const err = new Error('User not found');
    err.status = 404;
    throw err;
  }

  const match = await bcrypt.compare(currentPassword, user.password);
  if (!match) {
    const err = new Error('Current password is incorrect');
    err.status = 401;
    throw err;
  }

  user.password = await bcrypt.hash(newPassword, 10);
  user.mustChangePassword = false;
  await user.save();

  logger.info(`Password changed for user ${userId}`);
  return { message: 'Password changed successfully' };
};

module.exports = {
  register,
  login,
  forgotPassword,
  resetPassword,
  getMe,
  updateProfile,
  changePassword,
};
