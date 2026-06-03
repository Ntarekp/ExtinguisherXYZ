const express = require('express');
const router = express.Router();
const { verifyToken, authorise } = require('../middleware/auth');
const { verifyEmailService, hasEmailConfig } = require('../utils/sendEmail');
const { sendOverdueDigest } = require('../jobs/inspectionReminders');
const asyncHandler = require('../utils/asyncHandler');

/**
 * Notification microservice surface (email reminders & SMTP health).
 */

router.get(
  '/health',
  asyncHandler(async (req, res) => {
    const smtp = await verifyEmailService();
    res.json({
      success: true,
      service: 'notification',
      smtpConfigured: hasEmailConfig,
      smtpReady: smtp.ok,
      smtpDetail: smtp.reason || 'ok',
    });
  }),
);

router.post(
  '/reminders/run',
  verifyToken,
  authorise(['admin']),
  asyncHandler(async (req, res) => {
    await sendOverdueDigest();
    res.json({ success: true, message: 'Reminder digest job executed' });
  }),
);

module.exports = router;
