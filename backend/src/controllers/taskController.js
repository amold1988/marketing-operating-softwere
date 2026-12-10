const mongoose   = require('mongoose');
const Task       = require('../models/Task');
const User       = require('../models/User');
const NotifSvc   = require('../services/notifications/notificationService');
const { can }    = require('../middleware/permission');
const { success, paginated } = require('../utils/apiResponse');
const catchAsync = require('../utils/catchAsync');
const AppError   = require('../utils/appError');

const pick = (obj, keys) => Object.fromEntries(keys.filter(k => obj[k] !== undefined).map(k => [k, obj[k]]));
const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
const sameId = (a, b) => a && b && String(a._id || a) === String(b._id || b);

// Managers (can create or verify tasks) see every task. Everyone else sees ONLY tasks assigned to them.
const seesAllTasks = async (user) => (await can(user.role, 'tasks_verify')) || (await can(user.role, 'tasks_create'));

const loadTask = async (id) => {
  if (!mongoose.isValidObjectId(id)) throw new AppError('Invalid task id', 400);
  const task = await Task.findById(id);
  if (!task) throw new AppError('Task not found', 404);
  return task;
};
const assertAssignee = (task, user) => {
  if (!sameId(task.assignedTo, user._id)) throw new AppError('This task is not assigned to you', 403);
};
const ownerFilter = async (user) => (await seesAllTasks(user)) ? {} : { assignedTo: user._id };

// ── GET /api/tasks ──────────────────────────────────────────
exports.getTasks = catchAsync(async (req, res) => {
  const { page = 1, limit = 25, status, assignedTo, category, priority, myTasks } = req.query;
  const filter = { ...(await ownerFilter(req.user)) };
  if (status)   filter.status = status;
  if (category) filter.category = category;
  if (priority) filter.priority = priority;
  if (myTasks === 'true') filter.assignedTo = req.user._id;
  else if (assignedTo && !filter.assignedTo && mongoose.isValidObjectId(assignedTo)) filter.assignedTo = assignedTo;

  const skip = (Number(page) - 1) * Number(limit);
  const [tasks, total] = await Promise.all([
    Task.find(filter)
      .populate('assignedTo', 'name role')
      .populate('assignedBy', 'name')
      .populate('verifiedBy', 'name')
      .sort({ dueDate: 1 }).skip(skip).limit(Number(limit)),
    Task.countDocuments(filter),
  ]);
  paginated(res, tasks, total, page, limit);
});

// ── GET /api/tasks/stats ────────────────────────────────────
exports.getStats = catchAsync(async (req, res) => {
  const filter = await ownerFilter(req.user);
  const now = new Date();
  const open = { $nin: ['completed', 'verified', 'cancelled'] };
  const [byStatus, overdue, dueToday] = await Promise.all([
    Task.aggregate([{ $match: filter }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
    Task.countDocuments({ ...filter, dueDate: { $lt: now }, status: open }),
    Task.countDocuments({ ...filter, status: open,
      dueDate: { $gte: new Date(new Date().setHours(0,0,0,0)), $lte: new Date(new Date().setHours(23,59,59,999)) } }),
  ]);
  success(res, { byStatus, overdue, dueToday });
});

// ── GET /api/tasks/leaderboard ──────────────────────────────
// Only VERIFIED tasks count. Ranking: total score, then on-time rate.
exports.getLeaderboard = catchAsync(async (req, res) => {
  const match = { status: 'verified' };
  if (req.query.period === 'month') {
    const start = new Date(); start.setDate(1); start.setHours(0,0,0,0);
    match.verifiedAt = { $gte: start };
  }
  const board = await Task.aggregate([
    { $match: match },
    { $group: {
        _id: '$assignedTo',
        totalScore:     { $sum: '$scoreAwarded' },
        totalCompleted: { $sum: 1 },
        onTime:         { $sum: { $cond: [{ $lte: ['$completedAt', '$dueDate'] }, 1, 0] } },
    }},
    { $sort: { totalScore: -1, onTime: -1 } },
    { $limit: 20 },
    { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'user' } },
    { $unwind: { path: '$user', preserveNullAndEmptyArrays: false } },
    { $project: {
        name: '$user.name', role: '$user.role', totalScore: 1, totalCompleted: 1, onTime: 1,
        onTimeRate: { $round: [{ $multiply: [{ $divide: ['$onTime', '$totalCompleted'] }, 100] }, 0] },
    }},
  ]);
  success(res, { leaderboard: board });
});

// ── GET /api/tasks/:id ──────────────────────────────────────
exports.getTask = catchAsync(async (req, res) => {
  const base = await loadTask(req.params.id);
  if (!(await seesAllTasks(req.user))) assertAssignee(base, req.user);
  const task = await Task.findById(base._id)
    .populate('assignedTo', 'name role email')
    .populate('assignedBy', 'name')
    .populate('verifiedBy', 'name')
    .populate('comments.by', 'name')
    .populate('relatedLead', 'leadId customerName')
    .populate('relatedCampaign', 'name');
  success(res, { task });
});

// ── POST /api/tasks   (tasks_create) ────────────────────────
exports.createTask = catchAsync(async (req, res) => {
  const data = pick(req.body, ['title','description','category','priority','assignedTo','dueDate',
                               'maxScore','verificationRequired','relatedLead','relatedCampaign','tags']);
  if (!data.title || !String(data.title).trim()) throw new AppError('Title is required', 400);
  if (!data.assignedTo || !mongoose.isValidObjectId(data.assignedTo)) throw new AppError('Assignee is required', 400);
  if (!data.dueDate || isNaN(new Date(data.dueDate))) throw new AppError('A valid due date is required', 400);

  const assignee = await User.findOne({ _id: data.assignedTo, isActive: true }).select('_id name');
  if (!assignee) throw new AppError('Assignee not found or inactive', 400);

  data.maxScore = clamp(Number(data.maxScore) || 10, 1, 100);
  const task = await Task.create({ ...data, assignedBy: req.user._id,
    comments: [{ text: `Task assigned to ${assignee.name}`, by: req.user._id, isSystem: true }] });

  await NotifSvc.create({
    recipient: task.assignedTo, type: 'task_assigned', title: 'New Task Assigned', priority: task.priority,
    message: `"${task.title}" assigned to you. Due: ${new Date(task.dueDate).toLocaleDateString('en-IN')} · Max ${task.maxScore} pts`,
    link: '/tasks', createdBy: req.user._id,
  });
  success(res, { task }, 'Task created', 201);
});

// ── PUT /api/tasks/:id   (tasks_create) ─────────────────────
// Status, score and verification fields can NEVER be changed through this endpoint.
exports.updateTask = catchAsync(async (req, res) => {
  const task = await loadTask(req.params.id);
  if (['verified', 'cancelled'].includes(task.status)) throw new AppError(`A ${task.status} task cannot be edited`, 400);
  const data = pick(req.body, ['title','description','category','priority','assignedTo','dueDate','maxScore','verificationRequired','tags']);
  if (data.assignedTo && !mongoose.isValidObjectId(data.assignedTo)) throw new AppError('Invalid assignee', 400);
  if (data.maxScore !== undefined) data.maxScore = clamp(Number(data.maxScore) || 10, 1, 100);
  Object.assign(task, data);
  await task.save();
  success(res, { task });
});

// ── POST /api/tasks/:id/start   (assignee) ──────────────────
exports.startTask = catchAsync(async (req, res) => {
  const task = await loadTask(req.params.id);
  assertAssignee(task, req.user);
  if (task.status !== 'pending') throw new AppError('Only a pending task can be started', 400);
  task.status = 'in_progress';
  task.startedAt = new Date();
  task.comments.push({ text: 'Task started', by: req.user._id, isSystem: true });
  await task.save();
  success(res, { task }, 'Task started');
});

// ── POST /api/tasks/:id/submit   (assignee) ─────────────────
exports.submitTask = catchAsync(async (req, res) => {
  const note = (req.body.completionNote || '').trim();
  const task = await loadTask(req.params.id);
  assertAssignee(task, req.user);
  if (task.status === 'pending') throw new AppError('Start the task before submitting it', 400);
  if (task.status !== 'in_progress') throw new AppError('This task cannot be submitted in its current status', 400);
  if (!note) throw new AppError('Completion note is required', 400);

  task.completionNote = note;
  task.completedAt = new Date();
  task.status = task.verificationRequired ? 'pending_verification' : 'completed';
  task.comments.push({ text: `Submitted: ${note}`, by: req.user._id });
  await task.save();

  if (task.verificationRequired) {
    await NotifSvc.create({
      recipient: task.assignedBy, type: 'task_submitted', title: 'Task Awaiting Verification', priority: 'high',
      message: `"${task.title}" was submitted by ${req.user.name}. Verify it to close the task and award points.`,
      link: '/tasks', createdBy: req.user._id,
    });
  }
  success(res, { task }, task.verificationRequired ? 'Submitted for verification' : 'Task completed');
});

// ── POST /api/tasks/:id/verify   (tasks_verify) ─────────────
exports.verifyTask = catchAsync(async (req, res) => {
  const { approved, verificationNote, score } = req.body;
  const note = (verificationNote || '').trim();
  const task = await loadTask(req.params.id);

  if (task.status !== 'pending_verification') throw new AppError('Task is not awaiting verification', 400);
  if (sameId(task.assignedTo, req.user._id)) throw new AppError('You cannot verify your own task', 403);
  if (!note) throw new AppError('A verification message is required', 400);

  if (approved === true || approved === 'true') {
    // NOTE: explicit finite check so a score of 0 is honoured (0 is falsy!)
    const given = Number.isFinite(Number(score)) && score !== '' && score !== null ? Number(score) : task.maxScore;
    task.scoreAwarded = clamp(Math.round(given), 0, task.maxScore);
    task.status = 'verified';
    task.verifiedBy = req.user._id;
    task.verifiedAt = new Date();
    task.verificationNote = note;
    task.rejectionReason = undefined;
    task.comments.push({ text: `✅ Verified (${task.scoreAwarded}/${task.maxScore} pts): ${note}`, by: req.user._id, isSystem: true });
  } else {
    task.status = 'rejected';
    task.rejectionReason = note;
    task.verificationNote = undefined;
    task.resubmitCount += 1;
    task.comments.push({ text: `❌ Rejected: ${note}`, by: req.user._id, isSystem: true });
  }
  await task.save();

  const ok = task.status === 'verified';
  await NotifSvc.create({
    recipient: task.assignedTo, type: ok ? 'task_verified' : 'task_rejected',
    title: ok ? 'Task Verified' : 'Task Rejected', priority: ok ? 'medium' : 'high',
    message: ok ? `"${task.title}" verified — you earned ${task.scoreAwarded}/${task.maxScore} pts. ${note}`
                : `"${task.title}" was rejected: ${note}. Please fix and resubmit.`,
    link: '/tasks', createdBy: req.user._id,
  });
  success(res, { task }, ok ? 'Task verified' : 'Task rejected');
});

// ── POST /api/tasks/:id/resubmit   (assignee, after rejection) ──
exports.resubmitTask = catchAsync(async (req, res) => {
  const note = (req.body.completionNote || '').trim();
  const task = await loadTask(req.params.id);
  assertAssignee(task, req.user);
  if (task.status !== 'rejected') throw new AppError('Only rejected tasks can be resubmitted', 400);
  if (!note) throw new AppError('Resubmission note is required', 400);

  task.status = 'pending_verification';
  task.completionNote = note;
  task.completedAt = new Date();
  task.comments.push({ text: `🔄 Resubmitted (attempt ${task.resubmitCount + 1}): ${note}`, by: req.user._id });
  await task.save();

  await NotifSvc.create({
    recipient: task.assignedBy, type: 'task_submitted', title: 'Task Resubmitted', priority: 'high',
    message: `"${task.title}" was resubmitted by ${req.user.name}. Please verify again.`,
    link: '/tasks', createdBy: req.user._id,
  });
  success(res, { task }, 'Task resubmitted for verification');
});

// ── POST /api/tasks/:id/comment ─────────────────────────────
exports.addComment = catchAsync(async (req, res) => {
  const text = (req.body.text || '').trim();
  if (!text) throw new AppError('Comment text required', 400);
  const task = await loadTask(req.params.id);
  if (!(await seesAllTasks(req.user))) assertAssignee(task, req.user);
  task.comments.push({ text, by: req.user._id });
  await task.save();
  const updated = await Task.findById(task._id)
    .populate('assignedTo', 'name role email').populate('assignedBy', 'name')
    .populate('verifiedBy', 'name').populate('comments.by', 'name');
  success(res, { task: updated }, 'Comment added');
});

// ── DELETE /api/tasks/:id   (tasks_create) ──────────────────
exports.deleteTask = catchAsync(async (req, res) => {
  const task = await loadTask(req.params.id);
  await task.deleteOne();
  success(res, {}, 'Task deleted');
});
