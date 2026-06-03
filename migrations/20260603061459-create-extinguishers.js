'use strict';
module.exports = {
  async up(queryInterface, Sequelize) {

    await queryInterface.sequelize.query(`
      CREATE TYPE "enum_extinguishers_type"
      AS ENUM ('WATER','CO2','FOAM','DRY_CHEMICAL')
    `);
    await queryInterface.sequelize.query(`
      CREATE TYPE "enum_extinguishers_size"
      AS ENUM ('1.5lb','5lb','9lb','12lb')
    `);
    await queryInterface.sequelize.query(`
      CREATE TYPE "enum_extinguishers_status"
      AS ENUM ('ACTIVE','DUE_FOR_INSPECTION','UNDER_MAINTENANCE','EXPIRED','DECOMMISSIONED')
    `);

    await queryInterface.createTable('extinguishers', {
      id: {
        type:          Sequelize.INTEGER,
        primaryKey:    true,
        autoIncrement: true,
        allowNull:     false,
      },
      serialNumber: {
        type:      Sequelize.STRING(100),
        allowNull: false,
        unique:    true,
      },
      building: {
        type:      Sequelize.STRING(200),
        allowNull: false,
      },
      floor: {
        type:      Sequelize.STRING(50),
        allowNull: false,
      },
      room: {
        type:      Sequelize.STRING(100),
        allowNull: false,
      },
      locationDescription: {
        type:      Sequelize.TEXT,
        allowNull: true,
      },
      type: {
        type:      Sequelize.ENUM('WATER','CO2','FOAM','DRY_CHEMICAL'),
        allowNull: false,
      },
      size: {
        type:      Sequelize.ENUM('1.5lb','5lb','9lb','12lb'),
        allowNull: false,
      },
      installationDate: {
        type:      Sequelize.DATEONLY,
        allowNull: false,
      },
      lastInspectionDate: {
        type:      Sequelize.DATEONLY,
        allowNull: true,
      },
      expiryDate: {
        type:      Sequelize.DATEONLY,
        allowNull: false,
      },
      status: {
        type:         Sequelize.ENUM('ACTIVE','DUE_FOR_INSPECTION','UNDER_MAINTENANCE','EXPIRED','DECOMMISSIONED'),
        allowNull:    false,
        defaultValue: 'ACTIVE',
      },
      registeredById: {
        type:       Sequelize.INTEGER,
        allowNull:  true,
        references: { model: 'users', key: 'id' },
        onDelete:   'SET NULL',
      },
      createdAt: {
        type:         Sequelize.DATE,
        allowNull:    false,
        defaultValue: Sequelize.literal('NOW()'),
      },
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('extinguishers');
    await queryInterface.sequelize.query(`DROP TYPE IF EXISTS "enum_extinguishers_type"`);
    await queryInterface.sequelize.query(`DROP TYPE IF EXISTS "enum_extinguishers_size"`);
    await queryInterface.sequelize.query(`DROP TYPE IF EXISTS "enum_extinguishers_status"`);
  }
};