const express = require("express");
const router = express.Router();
const {
  getContacts, getContact, createContact, updateContact, setArchived,
} = require("../controllers/contactController");
const { protect } = require("../middleware/auth");

router.use(protect);

router.route("/").get(getContacts).post(createContact);
router.route("/:id").get(getContact).put(updateContact);
router.patch("/:id/archive", setArchived(true));
router.patch("/:id/restore", setArchived(false));

module.exports = router;
