'use strict';
module.exports = {
  async up(queryInterface, Sequelize) {

    await queryInterface.createTable('maintenances', {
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
      actionPerformed: {
        type:      Sequelize.TEXT,
        allowNull: false,
      },
      maintenanceDate: {
        type:      Sequelize.DATEONLY,
        allowNull: false,
      },
      issuesIdentified: {
        type:      Sequelize.TEXT,
        allowNull: true,
      },
      correctiveMeasures: {
        type:      Sequelize.TEXT,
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
    await queryInterface.dropTable('maintenances');
  }
};