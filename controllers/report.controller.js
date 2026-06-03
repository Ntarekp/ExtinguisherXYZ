const reportService    = require('../services/report.service');
const asyncHandler     = require('../utils/asyncHandler');
const { exportToPdf }  = require('../utils/exportPdf');
const { exportToCsv }  = require('../utils/exportCsv');

const inventory   = asyncHandler(async (req, res) => {
  const data = await reportService.getInventoryReport(req.query);
  res.json({ success: true, data });
});

const inspections = asyncHandler(async (req, res) => {
  const data = await reportService.getInspectionReport();
  res.json({ success: true, data });
});

const compliance  = asyncHandler(async (req, res) => {
  const data = await reportService.getComplianceReport();
  res.json({ success: true, data });
});

const maintenance = asyncHandler(async (req, res) => {
  const data = await reportService.getMaintenanceReport();
  res.json({ success: true, data });
});

const exportCompliance = asyncHandler(async (req, res) => {
  const { format = 'csv' } = req.query;
  const data    = await reportService.getComplianceReport();
  const headers = ['Building','Total','Active','Expired','Due for Inspection','Compliance %'];
  const rows    = data.byBuilding.map(b => [
    b.building, b.total, b.active, b.expired, b.dueForInspection, b.compliancePercentage
  ]);

  if (format === 'pdf') return exportToPdf(res, 'Compliance Report', headers, rows);
  exportToCsv(res, 'compliance_report', headers, rows);
});

module.exports = { inventory, inspections, compliance, maintenance, exportCompliance };