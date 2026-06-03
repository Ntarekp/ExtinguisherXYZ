const jwt    = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { User } = require('../models');
const logger   = require('../utils/logger');

const signToken = (user) =>
  jwt.sign(
    { userId: user.id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: `${process.env.JWT_EXPIRES_IN || 24}h` },
  );

const register = async (data) => {
  const { firstName, lastName, email, password, role, phone } = data;

  const existing = await User.findOne({ where: { email } });
  if (existing) {
    const err = new Error('A user with this email already exists');
    err.status = 409;
    throw err;
  }

  const hashed = await bcrypt.hash(password, 10);
  const user = await User.create({
    firstName,
    lastName,
    email,
    password: hashed,
    role: role || 'user',
    phone: phone || null,
    mustChangePassword: false,
  });

  logger.info(`New user registered: ${email} (${user.role})`);
  return user; // toJSON() strips the password
};

const login = async ({ email, password }) => {
  const user = await User.findOne({ where: { email } });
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

module.exports = { register, login, getMe, updateProfile, changePassword };
