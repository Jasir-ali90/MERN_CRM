const express = require("express");
const router = express.Router();
const {
  getActivities, createActivity, completeActivity, updateActivity,
  getTimeline, getFollowUps,
} = require("../controllers/activityController");
const { protect } = require("../middleware/auth");

router.use(protect);

router.route("/").get(getActivities).post(createActivity);
router.get("/follow-ups", getFollowUps);
router.get("/timeline", getTimeline);
router.route("/:id").put(updateActivity);
router.patch("/:id/complete", completeActivity);

module.exports = router;
