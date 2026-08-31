const Activity = require("../models/Activity");
const Lead = require("../models/Lead");
const Deal = require("../models/Deal");
const { getPagination, getSort, paginatedResponse } = require("../utils/listHelpers");

// Sales reps: only activities they own or on records assigned to them
const buildAccessFilter = (user) => {
  if (user.role === "Sales Representative") return { owner: user._id };
  return {};
};

// @desc   List activities with filters
// @route  GET /api/activities
const getActivities = async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = { ...buildAccessFilter(req.user) };

  if (req.query.type) filter.type = req.query.type;
  if (req.query.owner) filter.owner = req.query.owner;
  if (req.query.relatedModel && req.query.relatedId) {
    filter.relatedModel = req.query.relatedModel;
    filter.relatedId = req.query.relatedId;
  }
  if (req.query.isCompleted !== undefined)
    filter.isCompleted = req.query.isCompleted === "true";

  const [items, total] = await Promise.all([
    Activity.find(filter)
      .populate("owner", "name email")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Activity.countDocuments(filter),
  ]);

  res.json({ success: true, ...paginatedResponse(items, total, page, limit) });
};

// @desc   Create activity
// @route  POST /api/activities
const createActivity = async (req, res) => {
  const {
    type, subject, description, dateTime, outcome,
    owner, relatedModel, relatedId, dueDate, reminder,
  } = req.body;

  if (!type || !subject || !dateTime) {
    return res.status(400).json({
      success: false,
      message: "Type, subject and date/time are required",
    });
  }

  const activity = await Activity.create({
    type,
    subject,
    description,
    dateTime,
    outcome,
    owner: owner || req.user._id,
    relatedModel,
    relatedId,
    dueDate,
    reminder,
  });

  res.status(201).json({ success: true, message: "Activity created", activity });
};

// @desc   Mark activity complete (history preserved, never deleted)
// @route  PATCH /api/activities/:id/complete
const completeActivity = async (req, res) => {
  const activity = await Activity.findById(req.params.id);
  if (!activity)
    return res.status(404).json({ success: false, message: "Activity not found" });

  if (
    req.user.role === "Sales Representative" &&
    activity.owner?.toString() !== req.user._id.toString()
  ) {
    return res.status(403).json({
      success: false,
      message: "You can only complete your own activities",
    });
  }

  activity.isCompleted = true;
  activity.completedAt = new Date();
  if (req.body.outcome) activity.outcome = req.body.outcome;
  await activity.save();

  res.json({ success: true, message: "Activity completed", activity });
};

// @desc   Update activity
// @route  PUT /api/activities/:id
const updateActivity = async (req, res) => {
  const activity = await Activity.findById(req.params.id);
  if (!activity)
    return res.status(404).json({ success: false, message: "Activity not found" });

  const fields = ["type", "subject", "description", "dateTime", "outcome", "dueDate", "reminder", "relatedModel", "relatedId"];
  fields.forEach((f) => {
    if (req.body[f] !== undefined) activity[f] = req.body[f];
  });

  await activity.save();
  res.json({ success: true, message: "Activity updated", activity });
};

// @desc   Chronological timeline for a lead or deal
// @route  GET /api/activities/timeline?relatedModel=Lead&relatedId=xxx
const getTimeline = async (req, res) => {
  const { relatedModel, relatedId } = req.query;
  if (!relatedModel || !relatedId) {
    return res
      .status(400)
      .json({ success: false, message: "relatedModel and relatedId are required" });
  }

  const activities = await Activity.find({ relatedModel, relatedId })
    .populate("owner", "name email")
    .sort({ createdAt: -1 })
    .limit(100);

  res.json({ success: true, activities });
};

// @desc   Follow-up buckets: overdue, due today, upcoming
// @route  GET /api/activities/follow-ups
const getFollowUps = async (req, res) => {
  const filter = {
    ...buildAccessFilter(req.user),
    isCompleted: false,
    dueDate: { $ne: null },
  };

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const endOfToday = new Date(startOfToday);
  endOfToday.setDate(endOfToday.getDate() + 1);

  const [overdue, dueToday, upcoming] = await Promise.all([
    Activity.find({ ...filter, dueDate: { $lt: startOfToday } })
      .populate("owner", "name").sort({ dueDate: 1 }),
    Activity.find({
      ...filter,
      dueDate: { $gte: startOfToday, $lt: endOfToday },
    }).populate("owner", "name").sort({ dueDate: 1 }),
    Activity.find({ ...filter, dueDate: { $gte: endOfToday } })
      .populate("owner", "name").sort({ dueDate: 1 }).limit(50),
  ]);

  res.json({ success: true, overdue, dueToday, upcoming });
};

module.exports = {
  getActivities,
  createActivity,
  completeActivity,
  updateActivity,
  getTimeline,
  getFollowUps,
};
