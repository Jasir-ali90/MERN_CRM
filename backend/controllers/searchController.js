const Contact = require("../models/Contact");
const Company = require("../models/Company");
const Lead = require("../models/Lead");
const Deal = require("../models/Deal");
const { escapeRegex } = require("../utils/listHelpers");

// @desc   Global search across contacts, companies, leads and deals
// @route  GET /api/search?q=
const globalSearch = async (req, res) => {
  const q = (req.query.q || "").trim();
  if (!q) {
    return res.json({
      success: true,
      results: { contacts: [], companies: [], leads: [], deals: [] },
    });
  }

  const rx = new RegExp(escapeRegex(q), "i");

  // Sales reps only see their own leads/deals
  const isRep = req.user.role === "Sales Representative";
  const leadFilter = isRep
    ? { assignedTo: req.user._id, $or: [{ name: rx }, { company: rx }, { email: rx }] }
    : { $or: [{ name: rx }, { company: rx }, { email: rx }] };
  const dealFilter = isRep ? { owner: req.user._id, title: rx } : { title: rx };

  const [contacts, companies, leads, deals] = await Promise.all([
    Contact.find({
      $or: [{ name: rx }, { email: rx }, { phone: rx }],
      isArchived: false,
    })
      .select("name email phone company")
      .limit(5),
    Company.find({ name: rx, isArchived: false }).select("name industry").limit(5),
    Lead.find({ ...leadFilter, isArchived: false })
      .select("name company email status priority")
      .limit(5),
    Deal.find(dealFilter).select("title stage value").limit(5),
  ]);

  res.json({ success: true, results: { contacts, companies, leads, deals } });
};

module.exports = { globalSearch };
