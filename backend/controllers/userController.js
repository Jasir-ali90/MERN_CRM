const User = require("../models/User");
const Notification = require("../models/Notification");
const { getPagination, getSort, paginatedResponse, escapeRegex } = require("../utils/listHelpers");

const sanitizeUser = (u) => ({
  id: u._id,
  name: u.name,
  email: u.email,
  role: u.role,
  isActive: u.isActive,
  jobTitle: u.jobTitle,
  phone: u.phone,
  createdAt: u.createdAt,
});

// @desc   Create employee account (Admin only)
// @route  POST /api/users
const createUser = async (req, res) => {
  const { name, email, password, role, jobTitle, phone } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({
      success: false,
      message: "Name, email and password are required",
    });
  }
  if (password.length < 6) {
    return res.status(400).json({
      success: false,
      message: "Password must be at least 6 characters",
    });
  }

  const exists = await User.findOne({ email: email.toLowerCase() });
  if (exists) {
    return res.status(400).json({
      success: false,
      message: "A user with this email already exists",
    });
  }

  const user = await User.create({
    name,
    email,
    password,
    role: role || "Sales Representative",
    jobTitle,
    phone,
  });

  res.status(201).json({
    success: true,
    message: "User created successfully",
    user: sanitizeUser(user),
  });
};

// @desc   List users (Admin & Sales Manager)
// @route  GET /api/users
const getUsers = async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = {};

  if (req.query.search) {
    const rx = new RegExp(escapeRegex(req.query.search), "i");
    filter.$or = [{ name: rx }, { email: rx }];
  }
  if (req.query.role) filter.role = req.query.role;
  if (req.query.isActive !== undefined)
    filter.isActive = req.query.isActive === "true";

  const sort = getSort(req.query, { name: "name", createdAt: "createdAt" });

  const [users, total] = await Promise.all([
    User.find(filter).sort(sort).skip(skip).limit(limit),
    User.countDocuments(filter),
  ]);

  res.json({ success: true, ...paginatedResponse(users.map(sanitizeUser), total, page, limit) });
};

// @desc   Update user (Admin only)
// @route  PUT /api/users/:id
const updateUser = async (req, res) => {
  const { name, email, role, jobTitle, phone } = req.body;

  const user = await User.findById(req.params.id);
  if (!user) return res.status(404).json({ success: false, message: "User not found" });

  if (email && email.toLowerCase() !== user.email) {
    const exists = await User.findOne({ email: email.toLowerCase() });
    if (exists) {
      return res
        .status(400)
        .json({ success: false, message: "A user with this email already exists" });
    }
    user.email = email;
  }
  if (name !== undefined) user.name = name;
  if (role !== undefined) user.role = role;
  if (jobTitle !== undefined) user.jobTitle = jobTitle;
  if (phone !== undefined) user.phone = phone;

  await user.save();
  res.json({ success: true, message: "User updated", user: sanitizeUser(user) });
};

// @desc   Activate / deactivate account (Admin only)
// @route  PATCH /api/users/:id/activate | PATCH /api/users/:id/deactivate
const setUserActive = (active) => async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) return res.status(404).json({ success: false, message: "User not found" });

  if (user._id.equals(req.user._id) && !active) {
    return res.status(400).json({
      success: false,
      message: "You cannot deactivate your own account",
    });
  }

  user.isActive = active;
  await user.save();

  if (!active) {
    await Notification.createNotification({
      user: user._id,
      type: "account-deactivated",
      message: "Your account has been deactivated by an administrator.",
    });
  }

  res.json({
    success: true,
    message: `User ${active ? "activated" : "deactivated"}`,
    user: sanitizeUser(user),
  });
};

module.exports = { createUser, getUsers, updateUser, setUserActive };
