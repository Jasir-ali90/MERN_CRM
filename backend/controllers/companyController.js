const Company = require("../models/Company");
const { getPagination, getSort, paginatedResponse, escapeRegex } = require("../utils/listHelpers");

// @desc   List companies with search, filter, sort, pagination
// @route  GET /api/companies
const getCompanies = async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = {};

  if (req.query.archived === "true") filter.isArchived = true;
  else filter.isArchived = false;

  if (req.query.search) {
    const rx = new RegExp(escapeRegex(req.query.search), "i");
    filter.$or = [{ name: rx }, { industry: rx }, { address: rx }];
  }
  if (req.query.owner) filter.owner = req.query.owner;

  const sort = getSort(req.query, { name: "name", createdAt: "createdAt" });

  const [items, total] = await Promise.all([
    Company.find(filter).populate("owner", "name email").sort(sort).skip(skip).limit(limit),
    Company.countDocuments(filter),
  ]);

  res.json({ success: true, ...paginatedResponse(items, total, page, limit) });
};

// @desc   Get single company
// @route  GET /api/companies/:id
const getCompany = async (req, res) => {
  const company = await Company.findById(req.params.id).populate("owner", "name email");
  if (!company)
    return res.status(404).json({ success: false, message: "Company not found" });
  res.json({ success: true, company });
};

// @desc   Create company
// @route  POST /api/companies
const createCompany = async (req, res) => {
  const { name, industry, website, address, owner } = req.body;

  if (!name)
    return res.status(400).json({ success: false, message: "Company name is required" });

  const company = await Company.create({
    name,
    industry,
    website,
    address,
    owner: owner || req.user._id,
  });

  res.status(201).json({ success: true, message: "Company created", company });
};

// @desc   Update company
// @route  PUT /api/companies/:id
const updateCompany = async (req, res) => {
  const company = await Company.findById(req.params.id);
  if (!company)
    return res.status(404).json({ success: false, message: "Company not found" });

  const { name, industry, website, address, owner } = req.body;
  if (name !== undefined) company.name = name;
  if (industry !== undefined) company.industry = industry;
  if (website !== undefined) company.website = website;
  if (address !== undefined) company.address = address;
  if (owner !== undefined) company.owner = owner;

  await company.save();
  res.json({ success: true, message: "Company updated", company });
};

// @desc   Archive / restore company
// @route  PATCH /api/companies/:id/archive | PATCH /api/companies/:id/restore
const setArchived = (archived) => async (req, res) => {
  const company = await Company.findById(req.params.id);
  if (!company)
    return res.status(404).json({ success: false, message: "Company not found" });

  company.isArchived = archived;
  await company.save();
  res.json({
    success: true,
    message: `Company ${archived ? "archived" : "restored"}`,
    company,
  });
};

module.exports = {
  getCompanies,
  getCompany,
  createCompany,
  updateCompany,
  setArchived,
};
