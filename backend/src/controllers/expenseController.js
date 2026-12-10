const MarketingExpense = require('../models/MarketingExpense');
const { success, paginated } = require('../utils/apiResponse');
const catchAsync = require('../utils/catchAsync');
const AppError   = require('../utils/appError');

exports.getExpenses = catchAsync(async (req, res) => {
  const { page=1, limit=25, channel, startDate, endDate } = req.query;
  const filter = {};
  if (channel) filter.channel = channel;
  if (startDate || endDate) {
    filter.date = {};
    if (startDate) filter.date.$gte = new Date(startDate);
    if (endDate)   filter.date.$lte = new Date(endDate);
  }
  const skip = (Number(page)-1)*Number(limit);
  const [expenses, total] = await Promise.all([
    MarketingExpense.find(filter).populate('campaign','name').populate('createdBy','name').sort({ date:-1 }).skip(skip).limit(Number(limit)),
    MarketingExpense.countDocuments(filter),
  ]);
  paginated(res, expenses, total, page, limit);
});

exports.createExpense = catchAsync(async (req, res) => {
  const expense = await MarketingExpense.create({ ...req.body, createdBy: req.user._id });
  success(res, { expense }, 'Expense recorded', 201);
});

exports.updateExpense = catchAsync(async (req, res, next) => {
  const expense = await MarketingExpense.findByIdAndUpdate(req.params.id, req.body, { new:true });
  if (!expense) return next(new AppError('Expense not found', 404));
  success(res, { expense });
});

exports.deleteExpense = catchAsync(async (req, res, next) => {
  const expense = await MarketingExpense.findById(req.params.id);
  if (!expense) return next(new AppError('Expense not found', 404));
  await expense.deleteOne();
  success(res, {}, 'Expense deleted');
});
