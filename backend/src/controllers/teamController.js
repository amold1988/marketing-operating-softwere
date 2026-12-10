const mongoose   = require('mongoose');
const TeamMember = require('../models/TeamMember');
const User       = require('../models/User');
const Task       = require('../models/Task');
const Lead       = require('../models/Lead');
const { success } = require('../utils/apiResponse');
const catchAsync = require('../utils/catchAsync');
const AppError   = require('../utils/appError');

const pick = (obj, keys) => Object.fromEntries(keys.filter(k => obj[k] !== undefined).map(k => [k, obj[k]]));
const MEMBER_FIELDS = ['designation','department','reportingTo','joiningDate','skills','targets','isActive'];

// Live numbers from Leads + Tasks (never stale)
const liveStats = async (userIds) => {
  const [leadAgg, taskAgg] = await Promise.all([
    Lead.aggregate([
      { $match: { assignedTo: { $in: userIds }, isDuplicate: false } },
      { $group: { _id: '$assignedTo', assigned: { $sum: 1 }, converted: { $sum: { $cond: ['$isConverted', 1, 0] } },
                  revenue: { $sum: { $cond: ['$isConverted', { $ifNull: ['$conversionValue', 0] }, 0] } } } },
    ]),
    Task.aggregate([
      { $match: { assignedTo: { $in: userIds } } },
      { $group: { _id: '$assignedTo', total: { $sum: 1 },
                  verified: { $sum: { $cond: [{ $eq: ['$status', 'verified'] }, 1, 0] } },
                  score: { $sum: '$scoreAwarded' } } },
    ]),
  ]);
  const map = {};
  userIds.forEach(id => { map[String(id)] = { assigned: 0, converted: 0, revenue: 0, tasks: 0, verified: 0, score: 0 }; });
  leadAgg.forEach(l => Object.assign(map[String(l._id)] || (map[String(l._id)] = {}), { assigned: l.assigned, converted: l.converted, revenue: l.revenue }));
  taskAgg.forEach(t => Object.assign(map[String(t._id)] || (map[String(t._id)] = {}), { tasks: t.total, verified: t.verified, score: t.score }));
  return map;
};

exports.getAll = catchAsync(async (req, res) => {
  const filter = {};
  if (req.query.department) filter.department = req.query.department;
  if (req.query.isActive !== undefined) filter.isActive = req.query.isActive !== 'false';
  const members = (await TeamMember.find(filter).populate('user', 'name email phone role lastLogin').populate('reportingTo', 'name'))
    .filter(m => m.user);                       // skip members whose user was deleted
  const stats = await liveStats(members.map(m => m.user._id));
  const out = members.map(m => {
    const s = stats[String(m.user._id)] || {};
    return { ...m.toObject(), performance: {
      totalLeadsAssigned: s.assigned || 0, totalConverted: s.converted || 0, totalRevenue: s.revenue || 0,
      score: s.score || 0, taskCompletionRate: s.tasks ? Math.round((s.verified / s.tasks) * 100) : 0 } };
  }).sort((a, b) => b.performance.score - a.performance.score);
  success(res, { members: out });
});

exports.getOne = catchAsync(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new AppError('Invalid id', 400);
  const member = await TeamMember.findById(req.params.id).populate('user', 'name email phone role department lastLogin').populate('reportingTo', 'name');
  if (!member || !member.user) throw new AppError('Team member not found', 404);
  const s = (await liveStats([member.user._id]))[String(member.user._id)];
  success(res, { member, liveStats: s });
});

exports.create = catchAsync(async (req, res) => {
  const { userId } = req.body;
  if (!userId || !mongoose.isValidObjectId(userId)) throw new AppError('Select a user', 400);
  const user = await User.findById(userId).select('_id');
  if (!user) throw new AppError('User not found', 404);
  if (await TeamMember.findOne({ user: userId })) throw new AppError('This user is already in the team', 400);
  const member = await TeamMember.create({ ...pick(req.body, MEMBER_FIELDS), user: userId, createdBy: req.user._id });
  success(res, { member: await member.populate('user', 'name email role') }, 'Team member added', 201);
});

exports.update = catchAsync(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new AppError('Invalid id', 400);
  const member = await TeamMember.findByIdAndUpdate(req.params.id, pick(req.body, MEMBER_FIELDS), { new: true, runValidators: true }).populate('user', 'name email role');
  if (!member) throw new AppError('Team member not found', 404);
  success(res, { member });
});

exports.getLeaderboard = catchAsync(async (req, res) => {
  const match = { status: 'verified' };
  if (req.query.period === 'month') { const st = new Date(); st.setDate(1); st.setHours(0,0,0,0); match.verifiedAt = { $gte: st }; }
  const board = await Task.aggregate([
    { $match: match },
    { $group: { _id: '$assignedTo', totalScore: { $sum: '$scoreAwarded' }, totalCompleted: { $sum: 1 },
                onTime: { $sum: { $cond: [{ $lte: ['$completedAt', '$dueDate'] }, 1, 0] } } } },
    { $sort: { totalScore: -1, onTime: -1 } }, { $limit: 20 },
    { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'user' } },
    { $unwind: { path: '$user', preserveNullAndEmptyArrays: false } },
    { $project: { name: '$user.name', role: '$user.role', totalScore: 1, totalCompleted: 1, onTime: 1,
        onTimeRate: { $round: [{ $multiply: [{ $divide: ['$onTime', '$totalCompleted'] }, 100] }, 0] } } },
  ]);
  success(res, { leaderboard: board, period: req.query.period || 'all' });
});

exports.getPerformanceSummary = catchAsync(async (req, res) => {
  const members = (await TeamMember.find({ isActive: true }).populate('user', 'name role')).filter(m => m.user);
  const stats = await liveStats(members.map(m => m.user._id));
  const summary = members.map(m => {
    const s = stats[String(m.user._id)] || {};
    return { id: m._id, name: m.user.name, role: m.user.role, department: m.department,
      leadsAssigned: s.assigned || 0, leadsConverted: s.converted || 0,
      convRate: s.assigned ? Math.round((s.converted / s.assigned) * 100) : 0,
      tasksTotal: s.tasks || 0, tasksVerified: s.verified || 0,
      taskRate: s.tasks ? Math.round((s.verified / s.tasks) * 100) : 0, score: s.score || 0 };
  }).sort((a, b) => b.score - a.score);
  success(res, { summary });
});
