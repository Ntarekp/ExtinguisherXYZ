const { Inspection, Extinguisher, User } = require('../models');
const { getPagination } = require('../utils/paginate');
const { Op }            = require('sequelize');
const logger            = require('../utils/logger');
const {
  sendInspectionScheduledEmail,
  sendInspectionRequestNotificationEmail,
  hasEmailConfig,
} = require('../utils/sendEmail');

async function collectScheduleNotificationRecipients(inspectorId) {
  const emails = new Map();

  if (inspectorId) {
    const inspector = await User.findByPk(inspectorId);
    if (inspector?.email) {
      emails.set(inspector.email, {
        name: inspector.firstName,
        role: inspector.role,
      });
    }
    return emails;
  }

  const personnel = await User.findAll({
    where: {
      status: 'ACTIVE',
      role: { [Op.in]: ['admin', 'inspector'] },
      email: { [Op.ne]: null },
    },
    attributes: ['email', 'firstName', 'role'],
  });

  personnel.forEach((u) => {
    if (u.email) emails.set(u.email, { name: u.firstName, role: u.role });
  });

  const adminEmail = process.env.ADMIN_EMAIL;
  if (adminEmail && !emails.has(adminEmail)) {
    emails.set(adminEmail, { name: 'Administrator', role: 'admin' });
  }

  return emails;
}

async function notifyScheduledInspection({
  inspectorId,
  ext,
  scheduledDate,
  scheduledTime,
  requestedByLabel,
}) {
  const notifications = { sent: [], failed: [], skipped: false };

  if (!hasEmailConfig) {
    notifications.skipped = true;
    return notifications;
  }

  const recipients = await collectScheduleNotificationRecipients(inspectorId);

  for (const [to, meta] of recipients) {
    try {
      if (inspectorId && meta.role === 'inspector') {
        await sendInspectionScheduledEmail({
          to,
          inspectorName: meta.name,
          serialNumber: ext.serialNumber,
          building: ext.building,
          room: ext.room,
          scheduledDate,
          scheduledTime,
        });
      } else {
        await sendInspectionRequestNotificationEmail({
          to,
          recipientName: meta.name,
          serialNumber: ext.serialNumber,
          building: ext.building,
          room: ext.room,
          scheduledDate,
          scheduledTime,
          requestedBy: requestedByLabel,
        });
      }
      notifications.sent.push(to);
    } catch (err) {
      notifications.failed.push({ to, error: err.message });
      logger.warn(`Inspection notification email failed for ${to}: ${err.message}`);
    }
  }

  return notifications;
}

const scheduleInspection = async (data) => {
  const {
    requestingRole,
    requestingUserId,
    extinguisherId,
    scheduledDate,
    scheduledTime,
    notes,
  } = data;

  const ext = await Extinguisher.findByPk(extinguisherId);
  if (!ext) { const err = new Error('Extinguisher not found'); err.status = 404; throw err; }

  if (ext.status === 'DECOMMISSIONED') {
    const err = new Error('Cannot schedule inspection for decommissioned extinguisher');
    err.status = 400; throw err;
  }

  let inspectorId = data.inspectorId || null;

  // Staff users may only request inspections — cannot assign inspectors.
  if (requestingRole === 'user') {
    inspectorId = null;
  } else if (requestingRole === 'inspector' && !inspectorId && requestingUserId) {
    inspectorId = requestingUserId;
  }

  if (inspectorId) {
    const inspector = await User.findByPk(inspectorId);
    if (!inspector || inspector.role !== 'inspector') {
      const err = new Error('Assigned user must be an inspector');
      err.status = 400; throw err;
    }
  }

  const inspection = await Inspection.create({
    extinguisherId,
    inspectorId:    inspectorId || null,
    scheduledDate,
    scheduledTime:  scheduledTime || null,
    notes:          notes || null,
    status:         'SCHEDULED',
  });

  // Update extinguisher status
  ext.status = 'DUE_FOR_INSPECTION';
  await ext.save();

  logger.info(`Inspection scheduled: extinguisher ${extinguisherId} on ${scheduledDate} by role ${requestingRole || 'unknown'}`);

  let requestedByLabel;
  if (requestingUserId) {
    const requester = await User.findByPk(requestingUserId);
    if (requester) {
      requestedByLabel = `${requester.firstName} ${requester.lastName} (${requester.role})`;
    }
  }

  const notifications = await notifyScheduledInspection({
    inspectorId,
    ext,
    scheduledDate,
    scheduledTime,
    requestedByLabel,
  });

  return { inspection, notifications };
};

const completeInspection = async (id, { outcome, notes }, meta = {}) => {
  if (meta.requestingRole === 'user') {
    const err = new Error('Staff users cannot complete inspections');
    err.status = 403;
    throw err;
  }

  const inspection = await Inspection.findByPk(id, {
    include: [{ model: Extinguisher, as: 'extinguisher' }]
  });
  if (!inspection) { const err = new Error('Inspection not found'); err.status = 404; throw err; }
  if (inspection.status === 'COMPLETED') {
    const err = new Error('Inspection already completed'); err.status = 400; throw err;
  }

  inspection.status      = 'COMPLETED';
  inspection.outcome     = outcome;
  inspection.completedAt = new Date();
  inspection.notes       = notes || inspection.notes;
  await inspection.save();

  // Update extinguisher based on outcome
  const ext = inspection.extinguisher;
  ext.lastInspectionDate = new Date().toISOString().split('T')[0];
  if (outcome === 'PASS') {
    ext.status = 'ACTIVE';
  } else if (outcome === 'NEEDS_MAINTENANCE') {
    ext.status = 'UNDER_MAINTENANCE';
  } else {
    ext.status = 'DUE_FOR_INSPECTION';
  }
  await ext.save();

  logger.info(`Inspection ${id} completed: ${outcome}`);
  return inspection;
};

const getAllInspections = async (query) => {
  const { page, limit, status, extinguisherId } = query;
  const { limit: lim, offset, paginate } = getPagination({ page, limit });

  const where = {};
  if (status)          where.status          = status;
  if (extinguisherId)  where.extinguisherId  = extinguisherId;

  const { count, rows } = await Inspection.findAndCountAll({
    where,
    limit: lim,
    offset,
    order:    [['scheduledDate','DESC']],
    include:  [
      { model: Extinguisher, as: 'extinguisher', attributes: ['id','serialNumber','building','room'] },
      { model: User,         as: 'inspector',    attributes: ['id','firstName','lastName'] },
    ],
    distinct: true,
  });

  return { inspections: rows, pagination: paginate(count) };
};

const getInspectionById = async (id) => {
  const ins = await Inspection.findByPk(id, {
    include: [
      { model: Extinguisher, as: 'extinguisher' },
      { model: User,         as: 'inspector', attributes: ['id','firstName','lastName','email'] },
    ]
  });
  if (!ins) { const err = new Error('Inspection not found'); err.status = 404; throw err; }
  return ins;
};

module.exports = {
  scheduleInspection, completeInspection, getAllInspections, getInspectionById
};
