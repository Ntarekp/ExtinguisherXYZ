'use strict';
const { Sequelize, DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const User         = require('./user')(sequelize, DataTypes);
const Extinguisher = require('./extinguisher')(sequelize, DataTypes);
const Inspection   = require('./inspection')(sequelize, DataTypes);
const Maintenance  = require('./maintenance')(sequelize, DataTypes);

const models = { User, Extinguisher, Inspection, Maintenance, sequelize, Sequelize };

Object.values(models).forEach(model => {
  if (model && model.associate) model.associate(models);
});

module.exports = models;