'use strict';
module.exports = {
  async up(queryInterface, Sequelize) {

    await queryInterface.sequelize.query(`
      CREATE TYPE "enum_inspections_status"
      AS ENUM ('SCHEDULED','IN_PROGRESS','COMPLETED','OVERDUE','CANCELLED')
    `);
    await queryInterface.sequelize.query(`
      CREATE TYPE "enum_inspections_outcome"
      AS ENUM ('PASS','FAIL','NEEDS_MAINTENANCE')
    `);

    await queryInterface.createTable('inspections', {
      id: {
        type:          Sequelize.INTEGER,
        primaryKey:    true,
        autoIncrement: true,
        allowNull:     false,
      },
      extinguisherId: {
        type:       Sequelize.INTEGER,
        allowNull:  false,
        references: { model: 'extinguishers', key: 'id' },
        onDelete:   'RESTRICT',
      },
      inspectorId: {
        type:       Sequelize.INTEGER,
        allowNull:  true,
        references: { model: 'users', key: 'id' },
        onDelete:   'SET NULL',
      },
      scheduledDate: {
        type:      Sequelize.DATEONLY,
        allowNull: false,
      },
      scheduledTime: {
        type:      Sequelize.TIME,
        allowNull: true,
      },
      completedAt: {
        type:      Sequelize.DATE,
        allowNull: true,
      },
      status: {
        type:         Sequelize.ENUM('SCHEDULED','IN_PROGRESS','COMPLETED','OVERDUE','CANCELLED'),
        allowNull:    false,
        defaultValue: 'SCHEDULED',
      },
      outcome: {
        type:      Sequelize.ENUM('PASS','FAIL','NEEDS_MAINTENANCE'),
        allowNull: true,
      },
      notes: {
        type:      Sequelize.TEXT,
        allowNull: true,
      },
      createdAt: {
        type:         Sequelize.DATE,
        allowNull:    false,
        defaultValue: Sequelize.literal('NOW()'),
      },
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('inspections');
    await queryInterface.sequelize.query(`DROP TYPE IF EXISTS "enum_inspections_status"`);
    await queryInterface.sequelize.query(`DROP TYPE IF EXISTS "enum_inspections_outcome"`);
  }
};