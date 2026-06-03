/**
 * Notification job — overdue / due-for-inspection email digests (brief: reminders & alerts).
 * Runs when SERVICE is all | auth | inspection | notification.
 */
const cron = require('node-cron');
const { Op } = require('sequelize');
const { Inspection, Extinguisher, User } = require('../models');
const { sendComplianceAlertEmail, hasEmailConfig } = require('../utils/sendEmail');
const logger = require('../utils/logger');

const CRON_EXPR = process.env.REMINDER_CRON || '0 8 * * *'; // daily 08:00

async function sendOverdueDigest() {
  if (!hasEmailConfig) return;

  const today = new Date().toISOString().split('T')[0];

  const overdueInspections = await Inspection.count({
    where: {
      status: 'SCHEDULED',
      scheduledDate: { [Op.lt]: today },
    },
  });

  const dueExtinguishers = await Extinguisher.count({
    where: { status: 'DUE_FOR_INSPECTION' },
  });

  if (overdueInspections === 0 && dueExtinguishers === 0) return;

  const admins = await User.findAll({
    where: { role: 'admin', status: 'ACTIVE' },
    attributes: ['email', 'firstName'],
  });

  const bodyHtml = `
    <p><strong>${overdueInspections}</strong> scheduled inspection(s) are past due.</p>
    <p><strong>${dueExtinguishers}</strong> extinguisher(s) are marked due for inspection.</p>
    <p>Please review the TZW compliance dashboard.</p>
  `;

  for (const admin of admins) {
    try {
      await sendComplianceAlertEmail({
        to: admin.email,
        subject: 'TZW — inspection reminder digest',
        bodyHtml,
      });
    } catch (err) {
      logger.warn(`Reminder email failed for ${admin.email}: ${err.message}`);
    }
  }

  logger.info(
    `Reminder digest sent to ${admins.length} admin(s) (overdue inspections: ${overdueInspections}, due units: ${dueExtinguishers})`,
  );
}

function startReminderCron() {
  if (!hasEmailConfig) {
    logger.warn('Inspection reminder cron disabled (SMTP not configured).');
    return;
  }

  cron.schedule(CRON_EXPR, () => {
    sendOverdueDigest().catch((err) => logger.error(`Reminder cron error: ${err.message}`));
  });

  logger.info(`Inspection reminder cron scheduled (${CRON_EXPR})`);
}

module.exports = { startReminderCron, sendOverdueDigest };
