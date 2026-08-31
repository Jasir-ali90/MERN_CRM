const express = require("express");
const router = express.Router();
const {
  createUser, getUsers, updateUser, setUserActive,
} = require("../controllers/userController");
const { protect } = require("../middleware/auth");
const { authorize } = require("../middleware/roles");

router.use(protect);

// Admin & Manager can view users (needed for assignment dropdowns)
router.get("/", authorize("Admin", "Sales Manager"), getUsers);

// Admin-only management
router.post("/", authorize("Admin"), createUser);
router.put("/:id", authorize("Admin"), updateUser);
router.patch("/:id/activate", authorize("Admin"), setUserActive(true));
router.patch("/:id/deactivate", authorize("Admin"), setUserActive(false));

module.exports = router;
