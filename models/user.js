'use strict';
module.exports = (sequelize, DataTypes) => {
  const User = sequelize.define('User', {
    id:        { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    firstName: { type: DataTypes.STRING(100), allowNull: false },
    lastName:  { type: DataTypes.STRING(100), allowNull: false },
    email:     { type: DataTypes.STRING(255), allowNull: false, unique: true,
                 validate: { isEmail: { msg: 'Must be a valid email' } } },
    password:  { type: DataTypes.STRING(255), allowNull: false },
    role:      { type: DataTypes.ENUM('admin', 'inspector', 'user'), allowNull: false, defaultValue: 'user' },
    phone:     { type: DataTypes.STRING(20), allowNull: true },
    status:    { type: DataTypes.ENUM('ACTIVE','SUSPENDED'), allowNull: false, defaultValue: 'ACTIVE' },
    mustChangePassword: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
  }, {
    tableName: 'users', timestamps: true, updatedAt: false,
  });

  User.prototype.toJSON = function() {
    const v = { ...this.get() };
    delete v.password;
    return v;
  };

  return User;
};
