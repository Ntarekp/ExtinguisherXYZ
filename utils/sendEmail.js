const nodemailer = require('nodemailer');
const logger = require('./logger');
require('dotenv').config();

const emailHost = process.env.EMAIL_HOST;
const emailPort = Number(process.env.EMAIL_PORT || 587);
const emailUser = process.env.EMAIL_USER;
// Gmail app passwords are sometimes copied with spaces for readability.
const emailPass = (process.env.EMAIL_PASS || '').replace(/\s+/g, '');
const emailSecure = process.env.EMAIL_SECURE
  ? process.env.EMAIL_SECURE === 'true'
  : emailPort === 465;

const hasEmailConfig = Boolean(emailHost && emailPort && emailUser && emailPass);

const transporter = hasEmailConfig
  ? nodemailer.createTransport({
      host: emailHost,
      port: emailPort,
      secure: emailSecure,
      auth: {
        user: emailUser,
        pass: emailPass,
      },
    })
  : null;

if (!hasEmailConfig) {
  logger.warn(
    'Email service disabled: missing SMTP env vars (EMAIL_HOST, EMAIL_PORT, EMAIL_USER, EMAIL_PASS).',
  );
}

const verifyEmailService = async () => {
  if (!transporter) {
    return { ok: false, reason: 'missing_smtp_config' };
  }
  try {
    await transporter.verify();
    logger.info('Email service ready');
    return { ok: true };
  } catch (err) {
    logger.error(`Email service error: ${err.message}`);
    return { ok: false, reason: err.message };
  }
};

verifyEmailService();

const brandName = process.env.APP_NAME || 'TZW Fire Extinguisher System';
const supportEmail = process.env.ADMIN_EMAIL || process.env.EMAIL_USER || 'support@twz.ltd';

const sendEmail = async ({ to, subject, html }) => {
  if (!transporter) {
    throw new Error(
      'Email service is not configured. Set EMAIL_HOST, EMAIL_PORT, EMAIL_USER and EMAIL_PASS in .env.',
    );
  }
  const info = await transporter.sendMail({
    from: `"${brandName}" <${emailUser}>`,
    to,
    subject,
    html,
  });
  logger.info(`Email sent to ${to} — ${info.messageId}`);
  return info;
};

const sendWelcomeEmail = async ({ firstName, email, tempPassword, role }) => {
  const loginUrl =
    process.env.FRONTEND_URL ||
    process.env.APP_URL ||
    'http://localhost:3000';

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <div style="background: #C62828; padding: 20px; border-radius: 8px 8px 0 0;">
        <h2 style="color: white; margin: 0;">TZW LTD</h2>
        <p style="color: #ffcccc; margin: 4px 0 0;">Fire Extinguisher Management System</p>
      </div>
      <div style="background: #f9f9f9; padding: 24px; border-radius: 0 0 8px 8px; border: 1px solid #eee;">
        <p>Hello <strong>${firstName}</strong>,</p>
        <p>Your <strong>${role}</strong> account has been created on the TZW system.</p>
        <p>Use the credentials below to log in:</p>
        <div style="background: #fff; border: 1px solid #ddd; border-radius: 6px; padding: 16px; margin: 16px 0;">
          <p style="margin: 0 0 8px;"><strong>Login URL:</strong> <a href="${loginUrl}">${loginUrl}</a></p>
          <p style="margin: 0 0 8px;"><strong>Email:</strong> ${email}</p>
          <p style="margin: 0;"><strong>Temporary Password:</strong>
            <code style="background:#f0f0f0; padding: 2px 6px; border-radius: 4px;">${tempPassword}</code>
          </p>
        </div>
        <p style="color: #C62828; font-weight: bold;">
          You must change this password after your first login.
        </p>
        <p style="color: #888; font-size: 12px;">
          If you did not expect this email, contact ${supportEmail} immediately.
        </p>
      </div>
    </div>
  `;

  return sendEmail({
    to: email,
    subject: 'Your TZW Fire Extinguisher account',
    html,
  });
};

const sendPasswordResetEmail = async ({ firstName, email, resetUrl }) => {
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <div style="background: #C62828; padding: 20px; border-radius: 8px 8px 0 0;">
        <h2 style="color: white; margin: 0;">Password reset</h2>
      </div>
      <div style="background: #f9f9f9; padding: 24px; border: 1px solid #eee;">
        <p>Hello <strong>${firstName}</strong>,</p>
        <p>We received a request to reset your TZW account password.</p>
        <p><a href="${resetUrl}" style="background:#C62828;color:#fff;padding:10px 16px;border-radius:6px;text-decoration:none;display:inline-block;">Reset password</a></p>
        <p style="color:#888;font-size:12px;">This link expires in 1 hour. If you did not request a reset, ignore this email.</p>
      </div>
    </div>
  `;
  return sendEmail({ to: email, subject: 'Reset your TZW password', html });
};

const sendInspectionRequestNotificationEmail = async ({
  to,
  recipientName,
  serialNumber,
  building,
  room,
  scheduledDate,
  scheduledTime,
  requestedBy,
}) => {
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <div style="background: #C62828; padding: 16px; border-radius: 8px 8px 0 0;">
        <h2 style="color: white; margin: 0;">New inspection request</h2>
      </div>
      <div style="padding: 20px; border: 1px solid #eee; background: #fafafa;">
        <p>Hello <strong>${recipientName}</strong>,</p>
        <p>A fire extinguisher inspection has been scheduled and needs attention:</p>
        <ul>
          <li><strong>Serial:</strong> ${serialNumber}</li>
          <li><strong>Location:</strong> ${building} — ${room}</li>
          <li><strong>Date:</strong> ${scheduledDate}${scheduledTime ? ` at ${scheduledTime}` : ''}</li>
          ${requestedBy ? `<li><strong>Requested by:</strong> ${requestedBy}</li>` : ''}
        </ul>
        <p style="font-size:12px;color:#666;">Log in to the TZW portal to assign or complete the inspection.</p>
      </div>
    </div>
  `;
  return sendEmail({ to, subject: `Inspection request: ${serialNumber}`, html });
};

const sendInspectionScheduledEmail = async ({
  to,
  inspectorName,
  serialNumber,
  building,
  room,
  scheduledDate,
  scheduledTime,
}) => {
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <div style="background: #C62828; padding: 16px; border-radius: 8px 8px 0 0;">
        <h2 style="color: white; margin: 0;">Inspection scheduled</h2>
      </div>
      <div style="padding: 20px; border: 1px solid #eee; background: #fafafa;">
        <p>Hello <strong>${inspectorName}</strong>,</p>
        <p>You have been assigned a fire extinguisher inspection:</p>
        <ul>
          <li><strong>Serial:</strong> ${serialNumber}</li>
          <li><strong>Location:</strong> ${building} — ${room}</li>
          <li><strong>Date:</strong> ${scheduledDate}${scheduledTime ? ` at ${scheduledTime}` : ''}</li>
        </ul>
        <p style="font-size:12px;color:#666;">Log in to the TZW portal to complete the inspection record.</p>
      </div>
    </div>
  `;
  return sendEmail({ to, subject: `Inspection scheduled: ${serialNumber}`, html });
};

const sendComplianceAlertEmail = async ({ to, subject, bodyHtml }) => {
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <div style="background: #C62828; padding: 16px;"><h2 style="color:white;margin:0;">TZW compliance alert</h2></div>
      <div style="padding:20px;border:1px solid #eee;">${bodyHtml}</div>
    </div>
  `;
  return sendEmail({ to, subject, html });
};

module.exports = {
  sendEmail,
  sendWelcomeEmail,
  sendPasswordResetEmail,
  sendInspectionRequestNotificationEmail,
  sendInspectionScheduledEmail,
  sendComplianceAlertEmail,
  verifyEmailService,
  hasEmailConfig,
};
