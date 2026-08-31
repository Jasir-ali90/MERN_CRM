const express = require("express");
const router = express.Router();
const { getReports } = require("../controllers/dashboardController");
const { protect } = require("../middleware/auth");
const { authorize } = require("../middleware/roles");

// Reports available to Admin & Sales Manager only
router.get("/", protect, authorize("Admin", "Sales Manager"), getReports);

module.exports = router;
