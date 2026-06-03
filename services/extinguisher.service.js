const { Extinguisher, User, Inspection, Maintenance } = require('../models');
const { getPagination } = require('../utils/paginate');
const { Op }            = require('sequelize');
const logger            = require('../utils/logger');

const createExtinguisher = async (data, registeredById) => {
  const existing = await Extinguisher.findOne({ where: { serialNumber: data.serialNumber } });
  if (existing) {
    const err = new Error(`Serial number ${data.serialNumber} already registered`);
    err.status = 409; throw err;
  }

  const ext = await Extinguisher.create({ ...data, registeredById });
  logger.info(`Extinguisher registered: ${ext.serialNumber} by user ${registeredById}`);
  return ext;
};

const getAllExtinguishers = async (query) => {
  const {
    page, limit, status, type, building,
    search, sortBy = 'createdAt', sortOrder = 'DESC'
  } = query;

  const { limit: lim, offset, paginate } = getPagination({ page, limit });

  const where = {};
  if (status)   where.status   = status;
  if (type)     where.type     = type;
  if (building) where.building = { [Op.iLike]: `%${building}%` };
  if (search) {
    where[Op.or] = [
      { serialNumber:        { [Op.iLike]: `%${search}%` } },
      { building:            { [Op.iLike]: `%${search}%` } },
      { room:                { [Op.iLike]: `%${search}%` } },
      { locationDescription: { [Op.iLike]: `%${search}%` } },
    ];
  }

  // Validate sort field to prevent SQL injection
  const allowedSort = ['createdAt','expiryDate','status','building','serialNumber'];
  const safeSort    = allowedSort.includes(sortBy) ? sortBy : 'createdAt';
  const safeOrder   = sortOrder === 'ASC' ? 'ASC' : 'DESC';

  const { count, rows } = await Extinguisher.findAndCountAll({
    where,
    limit:    lim,
    offset,
    order:    [[safeSort, safeOrder]],
    include:  [{ model: User, as: 'registeredBy', attributes: ['id','firstName','lastName'] }],
    distinct: true,
  });

  return { extinguishers: rows, pagination: paginate(count) };
};

const getExtinguisherById = async (id) => {
  const ext = await Extinguisher.findByPk(id, {
    include: [
      { model: User,        as: 'registeredBy', attributes: ['id','firstName','lastName'] },
      { model: Inspection,  as: 'inspections',  limit: 5, order: [['createdAt','DESC']] },
      { model: Maintenance, as: 'maintenances', limit: 5, order: [['createdAt','DESC']] },
    ]
  });
  if (!ext) { const err = new Error('Extinguisher not found'); err.status = 404; throw err; }
  return ext;
};

const updateExtinguisher = async (id, updates) => {
  const ext = await Extinguisher.findByPk(id);
  if (!ext) { const err = new Error('Extinguisher not found'); err.status = 404; throw err; }

  const allowed = ['building','floor','room','locationDescription','type','size',
                   'installationDate','lastInspectionDate','expiryDate','status'];
  allowed.forEach(f => { if (updates[f] !== undefined) ext[f] = updates[f]; });

  await ext.save();
  logger.info(`Extinguisher updated: ${ext.serialNumber}`);
  return ext;
};

const deleteExtinguisher = async (id) => {
  const ext = await Extinguisher.findByPk(id);
  if (!ext) { const err = new Error('Extinguisher not found'); err.status = 404; throw err; }

  const activeInspections = await Inspection.count({
    where: { extinguisherId: id, status: ['SCHEDULED','IN_PROGRESS'] }
  });
  if (activeInspections > 0) {
    const err = new Error('Cannot delete — extinguisher has pending inspections');
    err.status = 400; throw err;
  }

  ext.status = 'DECOMMISSIONED';
  await ext.save();
  logger.info(`Extinguisher decommissioned: ${ext.serialNumber}`);
  return ext;
};

module.exports = {
  createExtinguisher, getAllExtinguishers, getExtinguisherById,
  updateExtinguisher, deleteExtinguisher
};