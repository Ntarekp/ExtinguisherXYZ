const nodemailer = require('nodemailer');
const logger = require('./logger');
require('dotenv').config();

const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST,
  port: parseInt(process.env.EMAIL_PORT, 10),
  secure: false,
  auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
});

transporter.verify((err) => {
  if (err) logger.error(`Email service error: ${err.message}`);
  else     logger.info('Email service ready');
});

const sendEmail = async ({ to, subject, html }) => {
  const info = await transporter.sendMail({
    from: `"TWZ Ltd" <${process.env.EMAIL_USER}>`,
    to,
    subject,
    html,
  });
  logger.info(`Email sent to ${to} - ${info.messageId}`);
  return info;
};

module.exports = { sendEmail };
