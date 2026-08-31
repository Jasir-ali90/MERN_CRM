const Attachment = require("../models/Attachment");
const path = require("path");
const fs = require("fs");
const { UPLOAD_DIR } = require("../middleware/upload");

// @desc   Upload attachment (multer handles type/size validation)
// @route  POST /api/attachments
const uploadAttachment = async (req, res) => {
  if (!req.file) {
    return res
      .status(400)
      .json({ success: false, message: "No file uploaded or file type not allowed" });
  }

  const { relatedModel, relatedId } = req.body;

  const attachment = await Attachment.create({
    originalName: req.file.originalname,
    storedName: req.file.filename,
    mimeType: req.file.mimetype,
    size: req.file.size,
    uploader: req.user._id,
    relatedModel,
    relatedId,
  });
  await attachment.populate("uploader", "name email");

  res.status(201).json({
    success: true,
    message: "File uploaded successfully",
    attachment,
  });
};

// @desc   List attachments for a record
// @route  GET /api/attachments?relatedModel=Lead&relatedId=xxx
const getAttachments = async (req, res) => {
  const { relatedModel, relatedId } = req.query;
  if (!relatedModel || !relatedId) {
    return res
      .status(400)
      .json({ success: false, message: "relatedModel and relatedId are required" });
  }

  const attachments = await Attachment.find({ relatedModel, relatedId })
    .populate("uploader", "name email")
    .sort({ createdAt: -1 });

  res.json({ success: true, attachments });
};

// @desc   Download attachment (authorized users only - no public static serving)
// @route  GET /api/attachments/:id/download
const downloadAttachment = async (req, res) => {
  const attachment = await Attachment.findById(req.params.id);
  if (!attachment)
    return res.status(404).json({ success: false, message: "Attachment not found" });

  const filePath = path.join(UPLOAD_DIR, attachment.storedName);
  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ success: false, message: "File missing on disk" });
  }

  res.download(filePath, attachment.originalName);
};

// @desc   Delete attachment
// @route  DELETE /api/attachments/:id
const deleteAttachment = async (req, res) => {
  const attachment = await Attachment.findById(req.params.id);
  if (!attachment)
    return res.status(404).json({ success: false, message: "Attachment not found" });

  // Only the uploader or Admin can delete
  if (
    req.user.role !== "Admin" &&
    attachment.uploader.toString() !== req.user._id.toString()
  ) {
    return res
      .status(403)
      .json({ success: false, message: "Only the uploader or an Admin can delete this file" });
  }

  const filePath = path.join(UPLOAD_DIR, attachment.storedName);
  if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
  await attachment.deleteOne();

  res.json({ success: true, message: "Attachment deleted" });
};

module.exports = { uploadAttachment, getAttachments, downloadAttachment, deleteAttachment };
