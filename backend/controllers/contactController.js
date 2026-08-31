const Contact = require("../models/Contact");
const Company = require("../models/Company");
const { getPagination, getSort, paginatedResponse, escapeRegex } = require("../utils/listHelpers");

// @desc   List contacts with search, filter, sort, pagination
// @route  GET /api/contacts
const getContacts = async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = {};

  // Archived records hidden by default; pass archived=true to view them
  if (req.query.archived === "true") filter.isArchived = true;
  else filter.isArchived = false;

  if (req.query.search) {
    const rx = new RegExp(escapeRegex(req.query.search), "i");
    filter.$or = [{ name: rx }, { email: rx }, { phone: rx }, { jobTitle: rx }];
  }
  if (req.query.company) filter.company = req.query.company;

  const sort = getSort(req.query, {
    name: "name",
    createdAt: "createdAt",
    email: "email",
  });

  const [items, total] = await Promise.all([
    Contact.find(filter)
      .populate("company", "name industry")
      .sort(sort)
      .skip(skip)
      .limit(limit),
    Contact.countDocuments(filter),
  ]);

  res.json({ success: true, ...paginatedResponse(items, total, page, limit) });
};

// @desc   Get single contact
// @route  GET /api/contacts/:id
const getContact = async (req, res) => {
  const contact = await Contact.findById(req.params.id).populate(
    "company",
    "name industry website address owner"
  );
  if (!contact)
    return res.status(404).json({ success: false, message: "Contact not found" });
  res.json({ success: true, contact });
};

// @desc   Create contact (duplicate email rejected)
// @route  POST /api/contacts
const createContact = async (req, res) => {
  const { name, email, phone, address, jobTitle, company, notes } = req.body;

  if (!name || !email) {
    return res
      .status(400)
      .json({ success: false, message: "Name and email are required" });
  }

  const duplicate = await Contact.findOne({ email: email.toLowerCase() });
  if (duplicate) {
    return res.status(400).json({
      success: false,
      message: `A contact with email "${email}" already exists`,
      errors: [{ field: "email", message: "This email is already in use" }],
    });
  }

  const contact = await Contact.create({
    name,
    email,
    phone,
    address,
    jobTitle,
    company: company || undefined,
    notes,
    createdBy: req.user._id,
  });

  res.status(201).json({ success: true, message: "Contact created", contact });
};

// @desc   Update contact
// @route  PUT /api/contacts/:id
const updateContact = async (req, res) => {
  const contact = await Contact.findById(req.params.id);
  if (!contact)
    return res.status(404).json({ success: false, message: "Contact not found" });

  const { name, email, phone, address, jobTitle, company, notes } = req.body;

  if (email && email.toLowerCase() !== contact.email) {
    const duplicate = await Contact.findOne({ email: email.toLowerCase() });
    if (duplicate) {
      return res.status(400).json({
        success: false,
        message: `A contact with email "${email}" already exists`,
        errors: [{ field: "email", message: "This email is already in use" }],
      });
    }
    contact.email = email;
  }
  if (name !== undefined) contact.name = name;
  if (phone !== undefined) contact.phone = phone;
  if (address !== undefined) contact.address = address;
  if (jobTitle !== undefined) contact.jobTitle = jobTitle;
  if (company !== undefined) contact.company = company;
  if (notes !== undefined) contact.notes = notes;

  await contact.save();
  res.json({ success: true, message: "Contact updated", contact });
};

// @desc   Archive / restore contact
// @route  PATCH /api/contacts/:id/archive | PATCH /api/contacts/:id/restore
const setArchived = (archived) => async (req, res) => {
  const contact = await Contact.findById(req.params.id);
  if (!contact)
    return res.status(404).json({ success: false, message: "Contact not found" });

  contact.isArchived = archived;
  await contact.save();
  res.json({
    success: true,
    message: `Contact ${archived ? "archived" : "restored"}`,
    contact,
  });
};

module.exports = {
  getContacts,
  getContact,
  createContact,
  updateContact,
  setArchived,
};
