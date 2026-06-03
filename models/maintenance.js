'use strict';
module.exports = (sequelize, DataTypes) => {
  const Maintenance = sequelize.define('Maintenance', {
    id:                 { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    extinguisherId:     { type: DataTypes.INTEGER, allowNull: false },
    inspectorId:        { type: DataTypes.INTEGER, allowNull: true  },
    actionPerformed:    { type: DataTypes.TEXT,     allowNull: false },
    maintenanceDate:    { type: DataTypes.DATEONLY, allowNull: false },
    issuesIdentified:   { type: DataTypes.TEXT,     allowNull: true  },
    correctiveMeasures: { type: DataTypes.TEXT,     allowNull: true  },
    notes:              { type: DataTypes.TEXT,     allowNull: true  },
  }, {
    tableName:  'maintenances',
    timestamps: true,
    updatedAt:  false,
  });

  Maintenance.associate = (models) => {
    Maintenance.belongsTo(models.Extinguisher, {
      foreignKey: 'extinguisherId',
      as:         'extinguisher',
    });
    Maintenance.belongsTo(models.User, {
      foreignKey: 'inspectorId',
      as:         'inspector',
    });
  };

  return Maintenance;
};