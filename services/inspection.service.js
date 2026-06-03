const { Inspection, Extinguisher, User } = require('../models');
const { getPagination } = require('../utils/paginate');
const { Op }            = require('sequelize');
const logger            = require('../utils/logger');

const scheduleInspection = async (data) => {
  const ext = await Extinguisher.findByPk(data.extinguisherId);
  if (!ext) { const err = new Error('Extinguisher not found'); err.status = 404; throw err; }

  if (ext.status === 'DECOMMISSIONED') {
    const err = new Error('Cannot schedule inspection for decommissioned extinguisher');
    err.status = 400; throw err;
  }

  if (data.inspectorId) {
    const inspector = await User.findByPk(data.inspectorId);
    if (!inspector || inspector.role !== 'inspector') {
      const err = new Error('Assigned user must be an inspector');
      err.status = 400; throw err;
    }
  }

  const inspection = await Inspection.create({
    extinguisherId: data.extinguisherId,
    inspectorId:    data.inspectorId || null,
    scheduledDate:  data.scheduledDate,
    scheduledTime:  data.scheduledTime || null,
    notes:          data.notes || null,
    status:         'SCHEDULED',
  });

  // Update extinguisher status
  ext.status = 'DUE_FOR_INSPECTION';
  await ext.save();

  logger.info(`Inspection scheduled: extinguisher ${data.extinguisherId} on ${data.scheduledDate}`);
  return inspection;
};

const completeInspection = async (id, { outcome, notes }) => {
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