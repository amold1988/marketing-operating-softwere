const mongoose = require('mongoose');
const CreativeRequest = require('../models/CreativeRequest');
const User     = require('../models/User');
const NotifSvc = require('../services/notifications/notificationService');
const { can }  = require('../middleware/permission');
const { success, paginated } = require('../utils/apiResponse');
const catchAsync = require('../utils/catchAsync');
const AppError   = require('../utils/appError');

const pick = (obj, keys) => Object.fromEntries(keys.filter(k => obj[k] !== undefined).map(k => [k, obj[k]]));
const sameId = (a, b) => a && b && String(a._id || a) === String(b._id || b);
const EDITABLE = ['title','platform','type','campaign','dimensions','aspectRatio','fileFormat','quantity','contentCopy','referenceUrl','deadline','priority'];

// Designers (creatives_design without approve/create) only see requests assigned to them.
const seesAll = async (user) => (await can(user.role, 'creatives_approve')) || (await can(user.role, 'creatives_create'));
const load = async (id) => {
  if (!mongoose.isValidObjectId(id)) throw new AppError('Invalid id', 400);
  const doc = await CreativeRequest.findById(id);
  if (!doc) throw new AppError('Creative request not found', 404);
  return doc;
};
const assertAssignedDesigner = (doc, user) => {
  if (!sameId(doc.assignedDesigner, user._id)) throw new AppError('This request is not assigned to you', 403);
};
const push = (doc, status, note, by) => doc.history.push({ status, note, by });

exports.getAll = catchAsync(async (req, res) => {
  const { page = 1, limit = 25, status, platform, priority } = req.query;
  const filter = {};
  if (status)   filter.status = status;
  if (platform) filter.platform = platform;
  if (priority) filter.priority = priority;
  if (!(await seesAll(req.user))) filter.assignedDesigner = req.user._id;
  const skip = (Number(page) - 1) * Number(limit);
  const [docs, total] = await Promise.all([
    CreativeRequest.find(filter).populate('assignedDesigner', 'name').populate('requestedBy', 'name')
      .populate('campaign', 'name').sort({ deadline: 1 }).skip(skip).limit(Number(limit)),
    CreativeRequest.countDocuments(filter),
  ]);
  paginated(res, docs, total, page, limit);
});

exports.getOne = catchAsync(async (req, res) => {
  const base = await load(req.params.id);
  if (!(await seesAll(req.user))) assertAssignedDesigner(base, req.user);
  const doc = await CreativeRequest.findById(base._id)
    .populate('assignedDesigner', 'name email').populate('requestedBy', 'name').populate('approvedBy', 'name')
    .populate('campaign', 'name channel').populate('history.by', 'name');
  success(res, { creative: doc });
});

exports.create = catchAsync(async (req, res) => {
  const data = pick(req.body, EDITABLE);
  if (!data.title || !String(data.title).trim()) throw new AppError('Title is required', 400);
  if (!data.deadline || isNaN(new Date(data.deadline))) throw new AppError('A valid deadline is required', 400);
  if (!data.campaign) delete data.campaign;
  const doc = await CreativeRequest.create({ ...data, requestedBy: req.user._id,
    history: [{ status: 'requested', note: 'Request created', by: req.user._id }] });

  const designers = await User.find({ role: 'designer', isActive: true }).select('_id');
  if (designers.length) {
    await NotifSvc.createBulk(designers.map(d => d._id), {
      type: 'creative_approval', title: 'New Creative Request', priority: doc.priority, link: '/creatives',
      message: `New ${doc.type} request: "${doc.title}" for ${doc.platform.replace(/_/g,' ')} — deadline ${new Date(doc.deadline).toLocaleDateString('en-IN')}`,
    });
  }
  success(res, { creative: doc }, 'Creative request created', 201);
});

// creatives_approve — brief fields only; status can only change through the workflow endpoints
exports.update = catchAsync(async (req, res) => {
  const doc = await load(req.params.id);
  if (['approved', 'published'].includes(doc.status)) throw new AppError(`An ${doc.status} request cannot be edited`, 400);
  Object.assign(doc, pick(req.body, EDITABLE));
  await doc.save();
  success(res, { creative: doc });
});

exports.assign = catchAsync(async (req, res) => {
  const { designerId, note } = req.body;
  if (!designerId || !mongoose.isValidObjectId(designerId)) throw new AppError('Select a designer', 400);
  const designer = await User.findOne({ _id: designerId, isActive: true, role: 'designer' }).select('_id name');
  if (!designer) throw new AppError('Designer not found or inactive', 400);
  const doc = await load(req.params.id);
  if (!['requested', 'assigned'].includes(doc.status)) throw new AppError('Only new or assigned requests can be (re)assigned', 400);

  doc.assignedDesigner = designer._id; doc.assignedAt = new Date(); doc.status = 'assigned';
  push(doc, 'assigned', note ? `Assigned to ${designer.name}: ${note}` : `Assigned to ${designer.name}`, req.user._id);
  await doc.save();
  await NotifSvc.create({ recipient: designer._id, type: 'creative_approval', title: 'Creative Task Assigned', priority: 'high',
    message: `"${doc.title}" has been assigned to you. Deadline: ${new Date(doc.deadline).toLocaleDateString('en-IN')}`,
    link: '/creatives', createdBy: req.user._id });
  success(res, { creative: doc }, 'Assigned to designer');
});

exports.start = catchAsync(async (req, res) => {
  const doc = await load(req.params.id);
  assertAssignedDesigner(doc, req.user);
  if (doc.status !== 'assigned') throw new AppError('Only an assigned request can be started', 400);
  doc.status = 'in_progress'; push(doc, 'in_progress', 'Work started', req.user._id);
  await doc.save();
  success(res, { creative: doc }, 'Work started');
});

exports.submitDraft = catchAsync(async (req, res) => {
  const note = (req.body.note || '').trim();
  const doc = await load(req.params.id);
  assertAssignedDesigner(doc, req.user);
  if (!['assigned', 'in_progress', 'changes_requested'].includes(doc.status)) throw new AppError('This request cannot be submitted in its current status', 400);
  if (!note) throw new AppError('A note is required when submitting a draft', 400);
  doc.status = 'draft_submitted'; push(doc, 'draft_submitted', note, req.user._id);
  await doc.save();
  if (doc.requestedBy) await NotifSvc.create({ recipient: doc.requestedBy, type: 'creative_approval', priority: 'high', link: '/creatives',
    title: 'Creative Draft Ready for Review', message: `Draft for "${doc.title}" was submitted by ${req.user.name}. Please review.` });
  success(res, { creative: doc }, 'Draft submitted');
});

exports.approve = catchAsync(async (req, res) => {
  const doc = await load(req.params.id);
  if (doc.status !== 'draft_submitted') throw new AppError('Only a submitted draft can be approved', 400);
  doc.status = 'approved'; doc.approvedBy = req.user._id; doc.approvedAt = new Date(); doc.revisionNotes = undefined;
  push(doc, 'approved', (req.body.note || '').trim() || 'Approved', req.user._id);
  await doc.save();
  if (doc.assignedDesigner) await NotifSvc.create({ recipient: doc.assignedDesigner, type: 'creative_approval', priority: 'medium', link: '/creatives',
    title: 'Creative Approved', message: `"${doc.title}" was approved by ${req.user.name}.` });
  success(res, { creative: doc }, 'Creative approved');
});

exports.requestChanges = catchAsync(async (req, res) => {
  const note = (req.body.note || '').trim();
  if (!note) throw new AppError('Please describe the changes needed', 400);
  const doc = await load(req.params.id);
  if (doc.status !== 'draft_submitted') throw new AppError('Changes can only be requested on a submitted draft', 400);
  doc.status = 'changes_requested'; doc.revisionNotes = note; doc.revisionCount += 1;
  push(doc, 'changes_requested', note, req.user._id);
  await doc.save();
  if (doc.assignedDesigner) await NotifSvc.create({ recipient: doc.assignedDesigner, type: 'creative_approval', priority: 'high', link: '/creatives',
    title: 'Creative Revision Requested', message: `Revision #${doc.revisionCount} for "${doc.title}": ${note}` });
  success(res, { creative: doc }, 'Changes requested');
});

exports.getStats = catchAsync(async (req, res) => {
  const filter = (await seesAll(req.user)) ? {} : { assignedDesigner: req.user._id };
  const [stats, overdue] = await Promise.all([
    CreativeRequest.aggregate([{ $match: filter }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
    CreativeRequest.countDocuments({ ...filter, deadline: { $lt: new Date() }, status: { $nin: ['approved', 'published', 'rejected'] } }),
  ]);
  success(res, { stats, overdue });
});
