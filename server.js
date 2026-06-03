require('dotenv').config();
const app       = require('./app');
const sequelize = require('./config/database');

const PORT    = process.env.PORT || 5000;
const SERVICE = (process.env.SERVICE || 'all').toLowerCase();

const start = async () => {
  try {
    await sequelize.authenticate();
    app.listen(PORT, () => {
      console.log(`[${SERVICE}-service] TWZ Fire Extinguisher API running on http://localhost:${PORT}`);
      console.log('Docs: http://localhost:' + PORT + '/api-docs');
      if (SERVICE === 'all') console.log('Admin login: check your .env ADMIN_EMAIL / Admin@1234');
    });
  } catch (err) {
    console.error('Startup failed:', err.message);
    process.exit(1);
  }
};

start();