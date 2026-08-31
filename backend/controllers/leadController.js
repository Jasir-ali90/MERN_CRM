const User = require("../models/User");
const Lead = require("../models/Lead");
const Contact = require("../models/Contact");
const Company = require("../models/Company");
const Deal = require("../models/Deal");
const Activity = require("../models/Activity");
const Notification = require("../models/Notification");
const {
  getPagination, getSort, paginatedResponse, escapeRegex,
} = require("../utils/listHelpers");

// Sales representatives only see leads assigned to them
const buildAccessFilter = (user) => {
  if (user.role === "Sales Representative") return { assignedTo: user._id };
  return {};
};

// @desc   List leads with filters, search, sort, pagination
// @route  GET /api/leads
const getLeads = async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = { ...buildAccessFilter(req.user) };

  if (req.query.archived === "true") filter.isArchived = true;
  else filter.isArchived = false;

  if (req.query.search) {
    const rx = new RegExp(escapeRegex(req.query.search), "i");
    filter.$or = [
      { name: rx }, { company: rx }, { email: rx },
      { phone: rx }, { interest: rx },
    ];
  }
  if (req.query.status) filter.status = req.query.status;
  if (req.query.source) filter.source = req.query.source;
  if (req.query.priority) filter.priority = req.query.priority;
  if (req.query.assignedTo) filter.assignedTo = req.query.assignedTo;

  if (req.query.from || req.query.to) {
    filter.createdAt = {};
    if (req.query.from) filter.createdAt.$gte = new Date(req.query.from);
    if (req.query.to) filter.createdAt.$lte = new Date(req.query.to);
  }

  const sort = getSort(req.query, {
    name: "name",
    createdAt: "createdAt",
    estimatedValue: "estimatedValue",
    priority: "priority",
  });

  const [items, total] = await Promise.all([
    Lead.find(filter)
      .populate("assignedTo", "name email")
      .populate("contact", "name email company")
      .sort(sort)
      .skip(skip)
      .limit(limit),
    Lead.countDocuments(filter),
  ]);

  res.json({ success: true, ...paginatedResponse(items, total, page, limit) });
};

// @desc   Get single lead
// @route  GET /api/leads/:id
const getLead = async (req, res) => {
  const lead = await Lead.findById(req.params.id)
    .populate("assignedTo", "name email role")
    .populate("contact")
    .populate("assignmentHistory.fromUser", "name")
    .populate("assignmentHistory.toUser", "name")
    .populate("createdBy", "name");

  if (!lead)
    return res.status(404).json({ success: false, message: "Lead not found" });

  if (
    req.user.role === "Sales Representative" &&
    lead.assignedTo?._id.toString() !== req.user._id.toString()
  ) {
    return res.status(403).json({
      success: false,
      message: "You can only access leads assigned to you",
    });
  }

  res.json({ success: true, lead });
};

// @desc   Create lead
// @route  POST /api/leads
const createLead = async (req, res) => {
  const {
    name, company, email, phone, source, interest,
    estimatedValue, notes, priority, assignedTo,
  } = req.body;

  if (!name)
    return res.status(400).json({ success: false, message: "Lead name is required" });

  // Sales reps can only create leads assigned to themselves
  let owner = req.user._id;
  if (req.user.role !== "Sales Representative" && assignedTo) {
    const assignee = await User.findById(assignedTo);
    if (!assignee)
      return res.status(400).json({ success: false, message: "Assigned user not found" });
    owner = assignee._id;
  }

  const lead = await Lead.create({
    name, company, email, phone, source, interest,
    estimatedValue, notes, priority,
    assignedTo: owner,
    createdBy: req.user._id,
    assignmentHistory: [{ fromUser: null, toUser: owner, at: new Date() }],
  });

  await Notification.createNotification({
    user: owner,
    type: "lead-assigned",
    message: `A new lead "${lead.name}" has been assigned to you.`,
    link: `/leads/${lead._id}`,
  });

  res.status(201).json({ success: true, message: "Lead created", lead });
};

// @desc   Update lead (basic fields + status)
// @route  PUT /api/leads/:id
const updateLead = async (req, res) => {
  const lead = await Lead.findById(req.params.id);
  if (!lead)
    return res.status(404).json({ success: false, message: "Lead not found" });

  if (
    req.user.role === "Sales Representative" &&
    lead.assignedTo?.toString() !== req.user._id.toString()
  ) {
    return res.status(403).json({
      success: false,
      message: "You can only update leads assigned to you",
    });
  }

  const fields = [
    "name", "company", "email", "phone", "source", "interest",
    "estimatedValue", "notes", "priority", "status",
  ];
  fields.forEach((f) => {
    if (req.body[f] !== undefined) lead[f] = req.body[f];
  });

  await lead.save();
  res.json({ success: true, message: "Lead updated", lead });
};

// @desc   Reassign lead (Admin & Sales Manager only) - preserves history
// @route  PATCH /api/leads/:id/assign
const assignLead = async (req, res) => {
  const { assignedTo } = req.body;
  if (!assignedTo)
    return res.status(400).json({ success: false, message: "assignedTo is required" });

  const lead = await Lead.findById(req.params.id);
  if (!lead)
    return res.status(404).json({ success: false, message: "Lead not found" });

  const newOwner = await User.findById(assignedTo);
  if (!newOwner)
    return res.status(400).json({ success: false, message: "Assigned user not found" });
  if (!newOwner.isActive)
    return res.status(400).json({
      success: false,
      message: "Cannot assign to a deactivated user",
    });

  const oldOwnerId = lead.assignedTo;
  if (oldOwnerId && oldOwnerId.toString() === newOwner._id.toString()) {
    return res
      .status(400)
      .json({ success: false, message: "Lead is already assigned to this user" });
  }

  lead.assignedTo = newOwner._id;
  lead.assignmentHistory.push({
    fromUser: oldOwnerId,
    toUser: newOwner._id,
    at: new Date(),
  });
  await lead.save();

  // Record assignment in activity history
  const oldUser = oldOwnerId ? await User.findById(oldOwnerId) : null;
  await Activity.create({
    type: "Note",
    subject: "Lead reassigned",
    description: `Lead reassigned from ${oldUser ? oldUser.name : "unassigned"} to ${newOwner.name}`,
    dateTime: new Date(),
    owner: req.user._id,
    relatedModel: "Lead",
    relatedId: lead._id,
  });

  await Notification.createNotification({
    user: newOwner._id,
    type: "lead-assigned",
    message: `Lead "${lead.name}" has been assigned to you.`,
    link: `/leads/${lead._id}`,
  });

  res.json({ success: true, message: "Lead reassigned", lead });
};

// @desc   Convert a qualified lead into contact + company + deal (no duplicates)
// @route  POST /api/leads/:id/convert
const convertLead = async (req, res) => {
  const lead = await Lead.findById(req.params.id);
  if (!lead)
    return res.status(404).json({ success: false, message: "Lead not found" });

  if (lead.status === "Converted") {
    return res
      .status(400)
      .json({ success: false, message: "This lead has already been converted" });
  }

  // 1. Reuse or create the company (dedupe by name)
  let company = null;
  if (lead.company) {
    company = await Company.findOne({
      name: new RegExp(`^${escapeRegex(lead.company)}$`, "i"),
    });
    if (!company) {
      company = await Company.create({
        name: lead.company,
        owner: lead.assignedTo || req.user._id,
      });
    }
  }

  // 2. Reuse or create the contact (dedupe by email)
  let contact = null;
  if (lead.email) {
    contact = await Contact.findOne({ email: lead.email.toLowerCase() });
  }
  if (!contact) {
    contact = await Contact.create({
      name: lead.name,
      email: lead.email || `no-email-${lead._id}@converted.local`,
      phone: lead.phone,
      company: company?._id,
      notes: lead.notes,
      createdBy: req.user._id,
    });
  } else if (company && !contact.company) {
    contact.company = company._id;
    await contact.save();
  }

  // 3. Create the deal
  const deal = await Deal.create({
    title: `${lead.name} - ${lead.interest || "New Opportunity"}`,
    contact: contact._id,
    company: company?._id,
    owner: lead.assignedTo || req.user._id,
    stage: "New Opportunity",
    value: lead.estimatedValue || 0,
    probability: 10,
    notes: `Converted from lead: ${lead.name}. ${lead.notes || ""}`.trim(),
    stageHistory: [{ stage: "New Opportunity", at: new Date(), by: req.user._id }],
    createdBy: req.user._id,
  });

  // 4. Mark the lead as converted
  lead.status = "Converted";
  lead.contact = contact._id;
  await lead.save();

  await Activity.create({
    type: "Note",
    subject: "Lead converted",
    description: `Lead converted into contact "${contact.name}" and deal "${deal.title}"`,
    dateTime: new Date(),
    owner: req.user._id,
    relatedModel: "Lead",
    relatedId: lead._id,
  });

  res.status(201).json({
    success: true,
    message: "Lead converted successfully",
    contact,
    company,
    deal,
  });
};

module.exports = {
  getLeads,
  getLead,
  createLead,
  updateLead,
  assignLead,
  convertLead,
};




