const { User } = require('../models');
const { getPagination } = require('../utils/paginate');

const getAllUsers = async (query) => {
  const { limit, offset, paginate } = getPagination(query);
  const { count, rows } = await User.findAndCountAll({
    limit, offset, order: [['createdAt', 'DESC']], distinct: true
  });
  return { users: rows, pagination: paginate(count) };
};

const updateRole = async (id, role) => {
  const allowed = ['admin', 'inspector', 'user'];
  if (!allowed.includes(role)) { const e = new Error('Invalid role'); e.status = 400; throw e; }
  const user = await User.findByPk(id);
  if (!user) { const e = new Error('User not found'); e.status = 404; throw e; }
  user.role = role;
  await user.save();
  return user;
};

const deactivateUser = async (id) => {
  const user = await User.findByPk(id);
  if (!user) { const e = new Error('User not found'); e.status = 404; throw e; }
  if (user.status === 'SUSPENDED') { const e = new Error('Already suspended'); e.status = 400; throw e; }
  user.status = 'SUSPENDED';
  await user.save();
  return user;
};

const activateUser = async (id) => {
  const user = await User.findByPk(id);
  if (!user) { const e = new Error('User not found'); e.status = 404; throw e; }
  if (user.status === 'ACTIVE') { const e = new Error('Account is already active'); e.status = 400; throw e; }
  user.status = 'ACTIVE';
  await user.save();
  return user;
};

module.exports = { getAllUsers, updateRole, deactivateUser, activateUser };
