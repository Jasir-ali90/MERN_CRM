const express = require("express");
const router = express.Router();
const {
  uploadAttachment, getAttachments, downloadAttachment, deleteAttachment,
} = require("../controllers/attachmentController");
const { protect } = require("../middleware/auth");
const { upload } = require("../middleware/upload");

router.use(protect);

router.post("/", upload.single("file"), uploadAttachment);
router.get("/", getAttachments);
router.get("/:id/download", downloadAttachment);
router.delete("/:id", deleteAttachment);

module.exports = router;
