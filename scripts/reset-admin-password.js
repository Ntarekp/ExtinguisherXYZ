/**
 * Reset the default admin password to match the seeder / docs.
 * Run from project root:
 *   node scripts/reset-admin-password.js
 * Docker:
 *   docker compose run --rm migrate node scripts/reset-admin-password.js
 */
require('dotenv').config();
const bcrypt = require('bcryptjs');
const { User } = require('../models');

const EMAIL = process.env.ADMIN_EMAIL || 'kpntare@gmail.com';
const PASSWORD = process.env.ADMIN_PASSWORD || 'Admin@1234';

(async () => {
  const user = await User.findOne({ where: { email: EMAIL } });
  if (!user) {
    console.error(`No user found with email: ${EMAIL}`);
    console.error('Run migrations and seed first: npm run migrate && npm run seed');
    process.exit(1);
  }

  user.password = await bcrypt.hash(PASSWORD, 10);
  user.status = 'ACTIVE';
  user.mustChangePassword = true;
  await user.save();

  const ok = await bcrypt.compare(PASSWORD, user.password);
  if (!ok) {
    console.error('Password reset failed verification.');
    process.exit(1);
  }

  console.log(`Admin password reset for ${EMAIL}`);
  console.log('Use password:', PASSWORD);
  process.exit(0);
})().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
