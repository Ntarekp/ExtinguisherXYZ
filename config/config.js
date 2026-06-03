// config/config.js
// Env-driven Sequelize-CLI config so migrations/seeds work both locally
// (DB_HOST=localhost) and inside Docker (DB_HOST=postgres) without edits.
require('dotenv').config();

const base = {
  username: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASS || 'postgres',
  database: process.env.DB_NAME || 'twz_extinguisher_db',
  host:     process.env.DB_HOST || '127.0.0.1',
  port:     Number(process.env.DB_PORT) || 5432,
  dialect:  'postgres',
  logging:  false,
};

module.exports = {
  development: base,
  test:        { ...base, database: process.env.DB_NAME_TEST || 'twz_extinguisher_test' },
  production:  base,
};
