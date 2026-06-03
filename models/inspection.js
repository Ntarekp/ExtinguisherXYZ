'use strict';
module.exports = (sequelize, DataTypes) => {
  const Inspection = sequelize.define('Inspection', {
    id:             { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    extinguisherId: { type: DataTypes.INTEGER, allowNull: false },
    inspectorId:    { type: DataTypes.INTEGER, allowNull: true  },
    scheduledDate:  { type: DataTypes.DATEONLY, allowNull: false },
    scheduledTime:  { type: DataTypes.TIME,     allowNull: true  },
    completedAt:    { type: DataTypes.DATE,     allowNull: true  },
    status: {
      type:         DataTypes.ENUM('SCHEDULED','IN_PROGRESS','COMPLETED','OVERDUE','CANCELLED'),
      defaultValue: 'SCHEDULED',
    },
    outcome: {
      type:      DataTypes.ENUM('PASS','FAIL','NEEDS_MAINTENANCE'),
      allowNull: true,
    },
    notes: { type: DataTypes.TEXT, allowNull: true },
  }, {
    tableName:  'inspections',
    timestamps: true,
    updatedAt:  false,
  });

  Inspection.associate = (models) => {
    Inspection.belongsTo(models.Extinguisher, {
      foreignKey: 'extinguisherId',
      as:         'extinguisher',
    });
    Inspection.belongsTo(models.User, {
      foreignKey: 'inspectorId',
      as:         'inspector',
    });
  };

  return Inspection;
};