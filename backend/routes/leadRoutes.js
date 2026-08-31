const express = require("express");
const router = express.Router();
const {
  getLeads, getLead, createLead, updateLead, assignLead, convertLead,
} = require("../controllers/leadController");
const { protect } = require("../middleware/auth");
const { authorize } = require("../middleware/roles");

router.use(protect);

router.route("/").get(getLeads).post(createLead);
router.route("/:id").get(getLead).put(updateLead);
router.patch("/:id/assign", authorize("Admin", "Sales Manager"), assignLead);
router.post("/:id/convert", convertLead);

module.exports = router;
