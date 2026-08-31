const express = require("express");
const router = express.Router();
const {
  getDeals, getDeal, createDeal, updateDeal, changeStage,
} = require("../controllers/dealController");
const { protect } = require("../middleware/auth");

router.use(protect);

router.route("/").get(getDeals).post(createDeal);
router.route("/:id").get(getDeal).put(updateDeal);
router.patch("/:id/stage", changeStage);

module.exports = router;
