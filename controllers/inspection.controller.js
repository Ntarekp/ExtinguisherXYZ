const inspectionService = require('../services/inspection.service');
const asyncHandler      = require('../utils/asyncHandler');

const schedule = asyncHandler(async (req, res) => {
  const { inspection, notifications } = await inspectionService.scheduleInspection({
    ...req.body,
    requestingRole: req.user.role,
    requestingUserId: req.user.userId,
  });
  res.status(201).json({
    success: true,
    message: 'Inspection scheduled',
    data: inspection,
    meta: { notifications },
  });
});

const complete = asyncHandler(async (req, res) => {
  const ins = await inspectionService.completeInspection(
    req.params.id,
    req.body,
    { requestingRole: req.user.role },
  );
  res.status(200).json({ success: true, message: 'Inspection completed', data: ins });
});

const getAll  = asyncHandler(async (req, res) => {
  const result = await inspectionService.getAllInspections(req.query);
  res.status(200).json({ success: true, data: result });
});

const getOne  = asyncHandler(async (req, res) => {
  const ins = await inspectionService.getInspectionById(req.params.id);
  res.status(200).json({ success: true, data: ins });
});

module.exports = { schedule, complete, getAll, getOne };