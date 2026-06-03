'use strict';
module.exports = (sequelize, DataTypes) => {
  const Extinguisher = sequelize.define('Extinguisher', {
    id:                  { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    serialNumber:        { type: DataTypes.STRING(100), allowNull: false, unique: true },
    building:            { type: DataTypes.STRING(200), allowNull: false },
    floor:               { type: DataTypes.STRING(50),  allowNull: false },
    room:                { type: DataTypes.STRING(100), allowNull: false },
    locationDescription: { type: DataTypes.TEXT,        allowNull: true  },
    type: {
      type:      DataTypes.ENUM('WATER','CO2','FOAM','DRY_CHEMICAL'),
      allowNull: false,
    },
    size: {
      type:      DataTypes.ENUM('1.5lb','5lb','9lb','12lb'),
      allowNull: false,
    },
    installationDate:   { type: DataTypes.DATEONLY, allowNull: false },
    lastInspectionDate: { type: DataTypes.DATEONLY, allowNull: true  },
    expiryDate:         { type: DataTypes.DATEONLY, allowNull: false },
    status: {
      type:         DataTypes.ENUM('ACTIVE','DUE_FOR_INSPECTION','UNDER_MAINTENANCE','EXPIRED','DECOMMISSIONED'),
      allowNull:    false,
      defaultValue: 'ACTIVE',
    },
    registeredById: { type: DataTypes.INTEGER, allowNull: true },
  }, {
    tableName:  'extinguishers',
    timestamps: true,
    updatedAt:  false,
  });

  Extinguisher.associate = (models) => {
    Extinguisher.belongsTo(models.User, {
      foreignKey: 'registeredById',
      as:         'registeredBy',
    });
    Extinguisher.hasMany(models.Inspection, {
      foreignKey: 'extinguisherId',
      as:         'inspections',
    });
    Extinguisher.hasMany(models.Maintenance, {
      foreignKey: 'extinguisherId',
      as:         'maintenances',
    });
  };

  return Extinguisher;
};