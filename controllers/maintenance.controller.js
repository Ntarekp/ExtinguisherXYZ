const maintenanceService = require('../services/maintenance.service');
const asyncHandler       = require('../utils/asyncHandler');

const log    = asyncHandler(async (req, res) => {
  const record = await maintenanceService.logMaintenance(req.body, req.user.userId);
  res.status(201).json({ success: true, message: 'Maintenance logged', data: record });
});

const getAll = asyncHandler(async (req, res) => {
  const result = await maintenanceService.getAllMaintenances(req.query);
  res.status(200).json({ success: true, data: result });
});

const getOne = asyncHandler(async (req, res) => {
  const m = await maintenanceService.getMaintenanceById(req.params.id);
  res.status(200).json({ success: true, data: m });
});

module.exports = { log, getAll, getOne };