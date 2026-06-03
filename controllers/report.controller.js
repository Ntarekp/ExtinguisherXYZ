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

const extinguishers = asyncHandler(async (req, res) => {
  const data = await reportService.getExtinguisherReport();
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

const exportInventory = asyncHandler(async (req, res) => {
  const { format = 'csv' } = req.query;
  const data = await reportService.getInventoryReport(req.query);
  const inv = data.inventory;
  const headers = ['Metric', 'Value'];
  const rows = [
    ['Generated at', data.generatedAt],
    ['Total in stock', data.totalInStock],
    ['Active', inv.active],
    ['Due for inspection', inv.dueForInspection],
    ['Under maintenance', inv.underMaintenance],
    ['Expired', inv.expired],
    ['Decommissioned', inv.decommissioned],
    ['New today', inv.newToday],
    ['New this month', inv.newThisMonth],
    ['New this year', inv.newThisYear],
  ];

  if (format === 'pdf') return exportToPdf(res, 'Inventory Report', headers, rows);
  exportToCsv(res, 'inventory_report', headers, rows);
});

const exportInspections = asyncHandler(async (req, res) => {
  const { format = 'csv' } = req.query;
  const data = await reportService.getInspectionReport();
  const ins = data.inspections;
  const summaryHeaders = ['Metric', 'Count'];
  const summaryRows = [
    ['Total', ins.total],
    ['Scheduled', ins.scheduled],
    ['Completed', ins.completed],
    ['Overdue', ins.overdue],
    ['Passed', ins.passed],
    ['Failed', ins.failed],
    ['Needs maintenance', ins.needsMaintenance],
  ];

  if (format === 'pdf') {
    return exportToPdf(res, 'Inspection Report', summaryHeaders, summaryRows);
  }

  const detailHeaders = ['ID', 'Serial', 'Building', 'Room', 'Scheduled Date', 'Status', 'Outcome'];
  const detailRows = (data.recent || []).map((r) => [
    r.id,
    r.serialNumber,
    r.building,
    r.room,
    r.scheduledDate,
    r.status,
    r.outcome || '',
  ]);

  const lines = [
    'Inspection summary',
    summaryHeaders.join(','),
    ...summaryRows.map((row) => row.join(',')),
    '',
    'Recent inspections',
    detailHeaders.join(','),
    ...detailRows.map((row) => row.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')),
  ];
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="inspection_report.csv"');
  res.status(200).send('\uFEFF' + lines.join('\r\n'));
});

const exportExtinguishersReport = asyncHandler(async (req, res) => {
  const { format = 'csv' } = req.query;
  const data = await reportService.getExtinguisherReport();
  const headers = ['Serial', 'Building', 'Floor', 'Room', 'Type', 'Size', 'Status', 'Installation', 'Expiry'];
  const rows = (data.extinguishers || []).map((e) => [
    e.serialNumber,
    e.building,
    e.floor,
    e.room,
    e.type,
    e.size,
    e.status,
    e.installationDate,
    e.expiryDate,
  ]);

  if (format === 'pdf') return exportToPdf(res, 'Extinguisher Report', headers, rows);
  exportToCsv(res, 'extinguisher_report', headers, rows);
});

const exportMaintenance = asyncHandler(async (req, res) => {
  const { format = 'csv' } = req.query;
  const data = await reportService.getMaintenanceReport();
  const headers = ['Date', 'Serial', 'Building', 'Room', 'Action', 'Issues identified', 'Corrective measures', 'Notes', 'Technician'];
  const rows = (data.history || []).map((m) => [
    m.maintenanceDate,
    m.serialNumber,
    m.building,
    m.room,
    m.actionPerformed,
    m.issuesIdentified || '',
    m.correctiveMeasures || '',
    m.notes || '',
    [m.inspectorFirstName, m.inspectorLastName].filter(Boolean).join(' '),
  ]);

  if (format === 'pdf') return exportToPdf(res, 'Maintenance Report', headers, rows);
  exportToCsv(res, 'maintenance_report', headers, rows);
});

module.exports = {
  inventory,
  inspections,
  extinguishers,
  compliance,
  maintenance,
  exportCompliance,
  exportInventory,
  exportInspections,
  exportExtinguishersReport,
  exportMaintenance,
};
