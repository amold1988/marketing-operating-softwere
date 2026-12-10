const Lead = require('../models/Lead');
const LeadActivity = require('../models/LeadActivity');
const User = require('../models/User');
const DuplicateService = require('../services/duplicateDetection/duplicateService');
const ImportService = require('../services/import/importService');
const { success, error, paginated } = require('../utils/apiResponse');
const catchAsync = require('../utils/catchAsync');
const AppError = require('../utils/appError');

/* ── helpers ─────────────────────────────── */
const log = (leadId, type, note, by, oldVal, newVal) =>
  LeadActivity.create({ lead: leadId, type, note, performedBy: by, oldValue: oldVal, newValue: newVal });

/* ── GET /api/leads ──────────────────────── */
exports.getLeads = catchAsync(async (req, res) => {
  const {
    page = 1, limit = 25, status, source, channel, assignedTo,
    search, startDate, endDate, priority, isConverted, isDuplicate = false,
    sortBy = 'enquiryDate', sortOrder = 'desc',
  } = req.query;

  const filter = { isDuplicate: isDuplicate === 'true' };
  if (status)      filter.status = status;
  if (source)      filter.source = source;
  if (channel)     filter.marketingChannel = channel;
  if (assignedTo)  filter.assignedTo = assignedTo;
  if (priority)    filter.priority = priority;
  if (isConverted !== undefined) filter.isConverted = isConverted === 'true';
  if (startDate || endDate) {
    filter.enquiryDate = {};
    if (startDate) filter.enquiryDate.$gte = new Date(startDate);
    if (endDate)   filter.enquiryDate.$lte = new Date(new Date(endDate).setHours(23,59,59));
  }
  if (search) filter.$text = { $search: search };

  const sort = { [sortBy]: sortOrder === 'asc' ? 1 : -1 };
  const skip = (Number(page) - 1) * Number(limit);

  const [leads, total] = await Promise.all([
    Lead.find(filter)
      .populate('assignedTo', 'name email')
      .populate('campaignId', 'name channel')
      .sort(sort).skip(skip).limit(Number(limit)),
    Lead.countDocuments(filter),
  ]);
  paginated(res, leads, total, page, limit);
});

/* ── GET /api/leads/stats ────────────────── */
exports.getLeadStats = catchAsync(async (req, res) => {
  const { startDate, endDate } = req.query;
  const dateFilter = {};
  if (startDate || endDate) {
    dateFilter.enquiryDate = {};
    if (startDate) dateFilter.enquiryDate.$gte = new Date(startDate);
    if (endDate)   dateFilter.enquiryDate.$lte = new Date(endDate);
  }

  const [byStatus, bySource, byChannel, byPriority, total] = await Promise.all([
    Lead.aggregate([{ $match: { isDuplicate: false, ...dateFilter } }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
    Lead.aggregate([{ $match: { isDuplicate: false, ...dateFilter } }, { $group: { _id: '$source', count: { $sum: 1 } } }, { $sort: { count: -1 } }, { $limit: 10 }]),
    Lead.aggregate([{ $match: { isDuplicate: false, ...dateFilter } }, { $group: { _id: '$marketingChannel', count: { $sum: 1 } } }]),
    Lead.aggregate([{ $match: { isDuplicate: false, ...dateFilter } }, { $group: { _id: '$priority', count: { $sum: 1 } } }]),
    Lead.countDocuments({ isDuplicate: false, ...dateFilter }),
  ]);

  success(res, { total, byStatus, bySource, byChannel, byPriority });
});

/* ── GET /api/leads/:id ──────────────────── */
exports.getLead = catchAsync(async (req, res, next) => {
  const lead = await Lead.findById(req.params.id)
    .populate('assignedTo',  'name email phone')
    .populate('campaignId',  'name channel')
    .populate('createdBy',   'name')
    .populate('updatedBy',   'name')
    .populate('duplicateOf', 'leadId customerName mobile email');
  if (!lead) return next(new AppError('Lead not found', 404));

  const activities = await LeadActivity.find({ lead: lead._id })
    .populate('performedBy', 'name').sort({ createdAt: -1 }).limit(50);

  success(res, { lead, activities });
});

/* ── POST /api/leads ─────────────────────── */
exports.createLead = catchAsync(async (req, res) => {
  const dupeCheck = await DuplicateService.check(req.body);

  const lead = await Lead.create({
    ...req.body,
    createdBy:  req.user._id,
    dataSource: 'manual',
    isDuplicate: dupeCheck.isDuplicate,
    duplicateOf: dupeCheck.isDuplicate ? dupeCheck.existingLead._id : undefined,
  });
  await log(lead._id, 'created', 'Lead created manually', req.user._id);

  success(res, {
    lead,
    duplicateWarning: dupeCheck.isDuplicate ? {
      matchedOn:    dupeCheck.matchedOn,
      existingLead: dupeCheck.existingLead,
    } : null,
  }, 'Lead created successfully', 201);
});

/* ── PUT /api/leads/:id ──────────────────── */
exports.updateLead = catchAsync(async (req, res, next) => {
  const lead = await Lead.findById(req.params.id);
  if (!lead) return next(new AppError('Lead not found', 404));

  const oldStatus   = lead.status;
  const oldPriority = lead.priority;
  Object.assign(lead, req.body, { updatedBy: req.user._id });
  await lead.save();

  if (oldStatus !== lead.status)
    await log(lead._id, 'status_changed', `Status changed: ${oldStatus} → ${lead.status}`, req.user._id, oldStatus, lead.status);
  else
    await log(lead._id, 'updated', 'Lead details updated', req.user._id);

  success(res, { lead });
});

/* ── DELETE /api/leads/:id ───────────────── */
exports.deleteLead = catchAsync(async (req, res, next) => {
  const lead = await Lead.findById(req.params.id);
  if (!lead) return next(new AppError('Lead not found', 404));
  await lead.deleteOne();
  await LeadActivity.deleteMany({ lead: lead._id });
  success(res, {}, 'Lead deleted');
});

/* ── POST /api/leads/:id/assign ─────────── */
exports.assignLead = catchAsync(async (req, res, next) => {
  const { assignedTo, note } = req.body;
  if (!assignedTo) return next(new AppError('assignedTo is required', 400));

  const [lead, user] = await Promise.all([
    Lead.findById(req.params.id),
    User.findById(assignedTo),
  ]);
  if (!lead) return next(new AppError('Lead not found', 404));
  if (!user) return next(new AppError('User not found', 404));

  const prevAssignee = lead.assignedTo;
  lead.assignedTo = assignedTo;
  lead.assignedAt = new Date();
  if (lead.status === 'new' || lead.status === 'verified') lead.status = 'assigned';
  await lead.save();

  await log(lead._id, prevAssignee ? 'reassigned' : 'assigned',
    note || `Lead assigned to ${user.name}`, req.user._id, prevAssignee, assignedTo);

  const updated = await Lead.findById(lead._id).populate('assignedTo', 'name email');
  success(res, { lead: updated }, 'Lead assigned successfully');
});

/* ── POST /api/leads/:id/follow-up ─────── */
exports.setFollowUp = catchAsync(async (req, res, next) => {
  const { nextFollowUp, note } = req.body;
  const lead = await Lead.findById(req.params.id);
  if (!lead) return next(new AppError('Lead not found', 404));
  lead.nextFollowUp = nextFollowUp;
  if (lead.status === 'assigned' || lead.status === 'contacted') lead.status = 'follow_up_pending';
  await lead.save();
  await log(lead._id, 'follow_up_set', note || `Follow-up set for ${nextFollowUp}`, req.user._id);
  success(res, { lead }, 'Follow-up scheduled');
});

/* ── POST /api/leads/:id/convert ────────── */
exports.convertLead = catchAsync(async (req, res, next) => {
  const { conversionValue, note } = req.body;
  const lead = await Lead.findById(req.params.id);
  if (!lead) return next(new AppError('Lead not found', 404));
  lead.isConverted   = true;
  lead.convertedAt   = new Date();
  lead.status        = 'converted';
  if (conversionValue) lead.conversionValue = conversionValue;
  await lead.save();
  await log(lead._id, 'converted', note || 'Lead converted to customer', req.user._id);
  success(res, { lead }, 'Lead converted successfully');
});

/* ── POST /api/leads/:id/activity ───────── */
exports.addActivity = catchAsync(async (req, res, next) => {
  const { type, note } = req.body;
  const lead = await Lead.findById(req.params.id);
  if (!lead) return next(new AppError('Lead not found', 404));
  await log(lead._id, type, note, req.user._id);
  success(res, {}, 'Activity logged');
});

/* ── POST /api/leads/import ─────────────── */
exports.importLeads = catchAsync(async (req, res, next) => {
  if (!req.file) return next(new AppError('No file uploaded', 400));
  const result = await ImportService.processFile(req.file, req.user._id);
  success(res, result, `Import complete: ${result.imported} leads imported`, 201);
});

/* ── POST /api/leads/bulk ───────────────── */
exports.bulkAction = catchAsync(async (req, res, next) => {
  const { action, ids, payload } = req.body;
  if (!ids?.length) return next(new AppError('No lead IDs provided', 400));

  let updated = 0;
  if (action === 'assign') {
    await Lead.updateMany({ _id: { $in: ids } }, { assignedTo: payload.assignedTo, assignedAt: new Date() });
    updated = ids.length;
  } else if (action === 'status') {
    await Lead.updateMany({ _id: { $in: ids } }, { status: payload.status });
    updated = ids.length;
  } else if (action === 'delete') {
    const res2 = await Lead.deleteMany({ _id: { $in: ids } });
    updated = res2.deletedCount;
  } else {
    return next(new AppError('Invalid bulk action', 400));
  }
  success(res, { updated }, `Bulk ${action} applied to ${updated} leads`);
});
