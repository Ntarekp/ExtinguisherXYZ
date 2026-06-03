'use strict';
const bcrypt = require('bcryptjs');
module.exports = {
  async up(queryInterface) {
    const hashed = await bcrypt.hash('Admin@1234', 10);
    await queryInterface.bulkInsert('users', [{
      firstName: 'Super', lastName: 'Admin',
      email: 'kpntare@gmail.com',
      password: hashed,
      role: 'admin',
      status: 'ACTIVE',
      mustChangePassword: true,
      createdAt: new Date(),
    }]);
  },
  async down(queryInterface) {
    await queryInterface.bulkDelete('users', { email: 'kpntare@gmail.com' });
  }
};
