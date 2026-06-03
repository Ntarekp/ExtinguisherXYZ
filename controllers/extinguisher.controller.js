const extService   = require('../services/extinguisher.service');
const asyncHandler = require('../utils/asyncHandler');
const { exportToPdf } = require('../utils/exportPdf');
const { exportToCsv } = require('../utils/exportCsv');

const create  = asyncHandler(async (req, res) => {
  const ext = await extService.createExtinguisher(req.body, req.user.userId);
  res.status(201).json({ success: true, message: 'Extinguisher registered', data: ext });
});

const getAll  = asyncHandler(async (req, res) => {
  const result = await extService.getAllExtinguishers(req.query);
  res.status(200).json({ success: true, data: result });
});

const getOne  = asyncHandler(async (req, res) => {
  const ext = await extService.getExtinguisherById(req.params.id);
  res.status(200).json({ success: true, data: ext });
});

const update  = asyncHandler(async (req, res) => {
  const ext = await extService.updateExtinguisher(req.params.id, req.body);
  res.status(200).json({ success: true, message: 'Updated', data: ext });
});

const remove  = asyncHandler(async (req, res) => {
  const ext = await extService.deleteExtinguisher(req.params.id);
  res.status(200).json({ success: true, message: 'Decommissioned', data: ext });
});

const exportList = asyncHandler(async (req, res) => {
  const { format = 'csv' } = req.query;
  const result = await extService.getAllExtinguishers({ ...req.query, limit: 10000 });
  const headers = ['ID','Serial No','Building','Floor','Room','Type','Size','Status','Expiry Date'];
  const rows    = result.extinguishers.map(e => [
    e.id, e.serialNumber, e.building, e.floor, e.room,
    e.type, e.size, e.status, e.expiryDate
  ]);

  if (format === 'pdf') {
    return exportToPdf(res, 'Fire Extinguisher Inventory', headers, rows);
  }
  exportToCsv(res, 'extinguishers', headers, rows);
});

module.exports = { create, getAll, getOne, update, remove, exportList };