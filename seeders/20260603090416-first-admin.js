'use strict';
const bcrypt = require('bcryptjs');

module.exports = {
  async up(queryInterface, Sequelize) {
    const email = process.env.ADMIN_EMAIL || 'kpntare@gmail.com';

    const existing = await queryInterface.sequelize.query(
      `SELECT id FROM users WHERE email = :email LIMIT 1`,
      {
        replacements: { email },
        type: Sequelize.QueryTypes.SELECT,
      },
    );

    if (Array.isArray(existing) && existing.length > 0) {
      return;
    }

    const hashed = await bcrypt.hash('Admin@1234', 10);
    const now = new Date();
    await queryInterface.bulkInsert('users', [{
      firstName: 'Super',
      lastName: 'Admin',
      email,
      password: hashed,
      role: 'admin',
      status: 'ACTIVE',
      mustChangePassword: true,
      createdAt: now,
      updatedAt: now,
    }]);
  },

  async down(queryInterface) {
    const email = process.env.ADMIN_EMAIL || 'kpntare@gmail.com';
    await queryInterface.bulkDelete('users', { email });
  },
};
