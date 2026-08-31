const express = require("express");
const router = express.Router();
const {
  getCompanies, getCompany, createCompany, updateCompany, setArchived,
} = require("../controllers/companyController");
const { protect } = require("../middleware/auth");

router.use(protect);

router.route("/").get(getCompanies).post(createCompany);
router.route("/:id").get(getCompany).put(updateCompany);
router.patch("/:id/archive", setArchived(true));
router.patch("/:id/restore", setArchived(false));

module.exports = router;
