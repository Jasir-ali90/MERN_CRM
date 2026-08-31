const User = require("../models/User");
const Deal = require("../models/Deal");
const Activity = require("../models/Activity");
const Notification = require("../models/Notification");
const {
  getPagination, getSort, paginatedResponse, escapeRegex,
} = require("../utils/listHelpers");
const { STAGE_PROBABILITY } = require("../models/Deal");

// Sales representatives only see deals they own
const buildAccessFilter = (user) => {
  if (user.role === "Sales Representative") return { owner: user._id };
  return {};
};

// @desc   List deals with filters (stage, owner, value range, close date)
// @route  GET /api/deals
const getDeals = async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = { ...buildAccessFilter(req.user) };

  if (req.query.search) {
    const rx = new RegExp(escapeRegex(req.query.search), "i");
    filter.title = rx;
  }
  if (req.query.stage) filter.stage = req.query.stage;
  if (req.query.owner) filter.owner = req.query.owner;

  // Value range filter
  if (req.query.minValue || req.query.maxValue) {
    filter.value = {};
    if (req.query.minValue) filter.value.$gte = Number(req.query.minValue);
    if (req.query.maxValue) filter.value.$lte = Number(req.query.maxValue);
  }

  // Expected close date range filter
  if (req.query.closeFrom || req.query.closeTo) {
    filter.expectedCloseDate = {};
    if (req.query.closeFrom) filter.expectedCloseDate.$gte = new Date(req.query.closeFrom);
    if (req.query.closeTo) filter.expectedCloseDate.$lte = new Date(req.query.closeTo);
  }

  const sort = getSort(req.query, {
    title: "title",
    createdAt: "createdAt",
    value: "value",
    expectedCloseDate: "expectedCloseDate",
    stage: "stage",
  });

  const [items, total] = await Promise.all([
    Deal.find(filter)
      .populate("owner", "name email")
      .populate("contact", "name email")
      .populate("company", "name")
      .sort(sort)
      .skip(skip)
      .limit(limit),
    Deal.countDocuments(filter),
  ]);

  res.json({ success: true, ...paginatedResponse(items, total, page, limit) });
};

// @desc   Get single deal
// @route  GET /api/deals/:id
const getDeal = async (req, res) => {
  const deal = await Deal.findById(req.params.id)
    .populate("owner", "name email role")
    .populate("contact")
    .populate("company")
    .populate("stageHistory.by", "name");

  if (!deal)
    return res.status(404).json({ success: false, message: "Deal not found" });

  if (
    req.user.role === "Sales Representative" &&
    deal.owner?._id.toString() !== req.user._id.toString()
  ) {
    return res
      .status(403)
      .json({ success: false, message: "You can only access deals assigned to you" });
  }

  res.json({ success: true, deal });
};

// @desc   Create deal
// @route  POST /api/deals
const createDeal = async (req, res) => {
  const {
    title, contact, company, owner, stage, value,
    expectedCloseDate, probability, products, notes,
  } = req.body;

  if (!title || value === undefined) {
    return res
      .status(400)
      .json({ success: false, message: "Deal title and value are required" });
  }

  // Sales reps can only create deals owned by themselves
  let dealOwner = req.user._id;
  if (req.user.role !== "Sales Representative" && owner) {
    const u = await User.findById(owner);
    if (!u)
      return res.status(400).json({ success: false, message: "Deal owner not found" });
    dealOwner = u._id;
  }

  const initialStage = stage || "New Opportunity";

  const deal = await Deal.create({
    title,
    contact,
    company,
    owner: dealOwner,
    stage: initialStage,
    value,
    expectedCloseDate,
    probability:
      probability !== undefined ? probability : STAGE_PROBABILITY[initialStage] ?? 10,
    products,
    notes,
    stageHistory: [{ stage: initialStage, at: new Date(), by: req.user._id }],
    createdBy: req.user._id,
  });

  res.status(201).json({ success: true, message: "Deal created", deal });
};

// @desc   Update deal basic fields
// @route  PUT /api/deals/:id
const updateDeal = async (req, res) => {
  const deal = await Deal.findById(req.params.id);
  if (!deal)
    return res.status(404).json({ success: false, message: "Deal not found" });

  if (
    req.user.role === "Sales Representative" &&
    deal.owner?.toString() !== req.user._id.toString()
  ) {
    return res
      .status(403)
      .json({ success: false, message: "You can only update deals assigned to you" });
  }

  const fields = ["title", "contact", "company", "value", "expectedCloseDate", "probability", "products", "notes"];
  fields.forEach((f) => {
    if (req.body[f] !== undefined) deal[f] = req.body[f];
  });

  // Reassignment (Admin & Manager only)
  if (req.body.owner !== undefined && req.body.owner !== deal.owner.toString()) {
    if (req.user.role === "Sales Representative") {
      return res.status(403).json({
        success: false,
        message: "Only Admins and Sales Managers can reassign deals",
      });
    }
    deal.owner = req.body.owner;
  }

  // Stage changes must go through the dedicated endpoint
  if (req.body.stage !== undefined && req.body.stage !== deal.stage) {
    return res.status(400).json({
      success: false,
      message: "Use PATCH /api/deals/:id/stage to change the deal stage",
    });
  }

  await deal.save();
  res.json({ success: true, message: "Deal updated", deal });
};

// @desc   Change deal stage (records history, enforces business rules)
// @route  PATCH /api/deals/:id/stage
const changeStage = async (req, res) => {
  const { stage, lostReason, actualCloseDate } = req.body;
  if (!stage)
    return res.status(400).json({ success: false, message: "New stage is required" });

  const deal = await Deal.findById(req.params.id);
  if (!deal)
    return res.status(404).json({ success: false, message: "Deal not found" });

  if (
    req.user.role === "Sales Representative" &&
    deal.owner?.toString() !== req.user._id.toString()
  ) {
    return res
      .status(403)
      .json({ success: false, message: "You can only update deals assigned to you" });
  }

  if (stage === deal.stage) {
    return res.status(400).json({ success: false, message: "Deal is already in this stage" });
  }

  // Business rule: Lost deals require a reason
  if (stage === "Lost" && !lostReason && !deal.lostReason) {
    return res.status(400).json({
      success: false,
      message: "A lost reason is required when a deal is marked Lost",
      errors: [{ field: "lostReason", message: "Lost reason is required" }],
    });
  }

  const oldStage = deal.stage;
  deal.stage = stage;
  deal.probability = STAGE_PROBABILITY[stage] ?? deal.probability;

  if (stage === "Lost") {
    deal.lostReason = lostReason || deal.lostReason;
    deal.actualCloseDate = undefined;
  }
  if (stage === "Won") {
    // Record the actual close date (defaults to today when not provided)
    deal.actualCloseDate = actualCloseDate ? new Date(actualCloseDate) : deal.actualCloseDate || new Date();
  }
  // Reopening a deal clears closed-only fields
  if (oldStage === "Lost" && stage !== "Lost") deal.lostReason = undefined;
  if (oldStage === "Won" && stage !== "Won") deal.actualCloseDate = undefined;

  deal.stageHistory.push({ stage, at: new Date(), by: req.user._id });
  await deal.save();

  // Record stage change in activity history
  await Activity.create({
    type: "Note",
    subject: "Deal stage changed",
    description: `Deal "${deal.title}" moved from "${oldStage}" to "${stage}"`,
    dateTime: new Date(),
    owner: req.user._id,
    relatedModel: "Deal",
    relatedId: deal._id,
  });

  // Notify the deal owner (if someone else made the change)
  if (deal.owner.toString() !== req.user._id.toString()) {
    await Notification.createNotification({
      user: deal.owner,
      type: "stage-changed",
      message: `Deal "${deal.title}" moved from "${oldStage}" to "${stage}".`,
      link: `/deals/${deal._id}`,
    });
  }

  // Notify on Won / Lost outcomes
  if (stage === "Won") {
    await Notification.createNotification({
      user: deal.owner,
      type: "deal-won",
      message: `Congratulations! Deal "${deal.title}" was marked Won.`,
      link: `/deals/${deal._id}`,
    });
  }
  if (stage === "Lost") {
    await Notification.createNotification({
      user: deal.owner,
      type: "deal-lost",
      message: `Deal "${deal.title}" was marked Lost. Reason: ${deal.lostReason}`,
      link: `/deals/${deal._id}`,
    });
  }

  res.json({ success: true, message: "Deal stage updated", deal });
};

module.exports = {
  getDeals,
  getDeal,
  createDeal,
  updateDeal,
  changeStage,
};


