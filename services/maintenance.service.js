const { Maintenance, Extinguisher, User } = require('../models');
const { getPagination } = require('../utils/paginate');
const logger            = require('../utils/logger');

const logMaintenance = async (data, inspectorId) => {
  const ext = await Extinguisher.findByPk(data.extinguisherId);
  if (!ext) { const err = new Error('Extinguisher not found'); err.status = 404; throw err; }

  const record = await Maintenance.create({
    extinguisherId:     data.extinguisherId,
    inspectorId:        data.inspectorId || inspectorId,
    actionPerformed:    data.actionPerformed,
    maintenanceDate:    data.maintenanceDate,
    issuesIdentified:   data.issuesIdentified   || null,
    correctiveMeasures: data.correctiveMeasures || null,
    notes:              data.notes              || null,
  });

  // If extinguisher was UNDER_MAINTENANCE, set back to ACTIVE
  if (ext.status === 'UNDER_MAINTENANCE') {
    ext.status = 'ACTIVE';
    await ext.save();
  }

  logger.info(`Maintenance logged: extinguisher ${data.extinguisherId}`);
  return record;
};

const getAllMaintenances = async (query) => {
  const { page, limit, extinguisherId } = query;
  const { limit: lim, offset, paginate } = getPagination({ page, limit });

  const where = {};
  if (extinguisherId) where.extinguisherId = extinguisherId;

  const { count, rows } = await Maintenance.findAndCountAll({
    where,
    limit: lim,
    offset,
    order:    [['maintenanceDate','DESC']],
    include:  [
      { model: Extinguisher, as: 'extinguisher', attributes: ['id','serialNumber','building'] },
      { model: User,         as: 'inspector',    attributes: ['id','firstName','lastName'] },
    ],
    distinct: true,
  });

  return { maintenances: rows, pagination: paginate(count) };
};

const getMaintenanceById = async (id) => {
  const m = await Maintenance.findByPk(id, {
    include: [
      { model: Extinguisher, as: 'extinguisher' },
      { model: User,         as: 'inspector', attributes: ['id','firstName','lastName'] },
    ]
  });
  if (!m) { const err = new Error('Maintenance record not found'); err.status = 404; throw err; }
  return m;
};

module.exports = { logMaintenance, getAllMaintenances, getMaintenanceById };