const Lead = require("../models/Lead");
const Deal = require("../models/Deal");
const Activity = require("../models/Activity");

// Shared aggregation logic for dashboard + reports.
// from/to: date range; userId: filter activity/report per sales user.
const buildReport = async ({ from, to, userId }) => {
  const range = {};
  if (from) range.$gte = new Date(from);
  if (to) {
    const end = new Date(to);
    end.setHours(23, 59, 59, 999);
    range.$lte = end;
  }
  const hasRange = Object.keys(range).length > 0;

  // ----- Lead filters -----
  const leadFilter = {};
  if (hasRange) leadFilter.createdAt = range;
  if (userId) leadFilter.assignedTo = userId;

  // ----- Deal filters -----
  const dealFilter = {};
  if (userId) dealFilter.owner = userId;

  const [
    totalLeads,
    qualifiedLeads,
    convertedLeads,
    leadsByStatus,
    leadsBySource,
    activeDeals,
    wonDeals,
    lostDeals,
    pipelineAgg,
    dealsByStage,
    monthlyWon,
    activityByUser,
    overdueFollowUps,
    closingSoon,
  ] = await Promise.all([
    Lead.countDocuments(leadFilter),
    Lead.countDocuments({ ...leadFilter, status: "Qualified" }),
    Lead.countDocuments({ ...leadFilter, status: "Converted" }),
    Lead.aggregate([
      { $match: leadFilter },
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]),
    Lead.aggregate([
      { $match: leadFilter },
      { $group: { _id: "$source", count: { $sum: 1 } } },
    ]),
    Deal.countDocuments({ ...dealFilter, stage: { $nin: ["Won", "Lost"] } }),
    Deal.countDocuments({ ...dealFilter, stage: "Won" }),
    Deal.countDocuments({ ...dealFilter, stage: "Lost" }),
    // Pipeline value + weighted pipeline value (open deals only)
    Deal.aggregate([
      {
        $match: {
          ...dealFilter,
          stage: { $nin: ["Won", "Lost"] },
          ...(hasRange ? { createdAt: range } : {}),
        },
      },
      {
        $group: {
          _id: null,
          pipelineValue: { $sum: "$value" },
          weightedPipelineValue: {
            $sum: { $multiply: ["$value", { $divide: ["$probability", 100] }] },
          },
        },
      },
    ]),
    Deal.aggregate([
      { $match: { ...dealFilter, ...(hasRange ? { createdAt: range } : {}) } },
      { $group: { _id: "$stage", count: { $sum: 1 }, value: { $sum: "$value" } } },
    ]),
    // Monthly won revenue based on actual close date
    Deal.aggregate([
      {
        $match: {
          ...dealFilter,
          stage: "Won",
          actualCloseDate: {
            $ne: null,
            ...(hasRange ? range : {}),
          },
        },
      },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m", date: "$actualCloseDate" } },
          revenue: { $sum: "$value" },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Activity.aggregate([
      {
        $match: {
          ...(hasRange ? { createdAt: range } : {}),
          ...(userId ? { owner: userId } : {}),
        },
      },
      { $group: { _id: "$owner", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
    Activity.countDocuments({
      ...(userId ? { owner: userId } : {}),
      isCompleted: false,
      dueDate: { $ne: null, $lt: new Date() },
    }),
    // Open deals with expected close date within the next 7 days
    Deal.countDocuments({
      ...dealFilter,
      stage: { $nin: ["Won", "Lost"] },
      expectedCloseDate: {
        $ne: null,
        $gte: new Date(),
        $lte: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    }),
  ]);

  const activityOwners = await Activity.populate(activityByUser, {
    path: "_id",
    select: "name email",
  });

  return {
    summary: {
      totalLeads,
      qualifiedLeads,
      convertedLeads,
      activeDeals,
      wonDeals,
      lostDeals,
      pipelineValue: pipelineAgg[0]?.pipelineValue || 0,
      weightedPipelineValue: pipelineAgg[0]?.weightedPipelineValue || 0,
      leadConversionRate:
        totalLeads > 0 ? Math.round((convertedLeads / totalLeads) * 1000) / 10 : 0,
      overdueFollowUps,
      dealsClosingSoon: closingSoon,
    },
    leadsByStatus: leadsByStatus.map((r) => ({ status: r._id, count: r.count })),
    leadsBySource: leadsBySource.map((r) => ({ source: r._id, count: r.count })),
    dealsByStage: dealsByStage.map((r) => ({ stage: r._id, count: r.count, value: r.value })),
    monthlyWonRevenue: monthlyWon.map((r) => ({ month: r._id, revenue: r.revenue, count: r.count })),
    activityByUser: activityOwners.map((r) => ({
      user: r._id ? { id: r._id._id, name: r._id.name, email: r._id.email } : { name: "Deleted user" },
      count: r.count,
    })),
  };
};

// @desc   Dashboard overview
// @route  GET /api/dashboard?from&to&userId
const getDashboard = async (req, res) => {
  const data = await buildReport({
    from: req.query.from,
    to: req.query.to,
    userId: req.query.userId,
  });
  res.json({ success: true, ...data });
};

// @desc   Reports with date-range and sales-user filters
// @route  GET /api/reports?from&to&userId
const getReports = async (req, res) => {
  const data = await buildReport({
    from: req.query.from,
    to: req.query.to,
    userId: req.query.userId,
  });
  res.json({ success: true, ...data });
};

module.exports = { getDashboard, getReports };

