const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    type: {
      type: String,
      enum: [
        "lead-assigned",
        "followup-due",
        "stage-changed",
        "close-date-approaching",
        "deal-won",
        "deal-lost",
        "account-deactivated",
      ],
      required: true,
    },
    message: { type: String, required: true },
    link: { type: String },
    isRead: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// Helper to create notifications without throwing on failure
notificationSchema.statics.createNotification = async function (data) {
  try {
    return await this.create(data);
  } catch (err) {
    console.error("Failed to create notification:", err.message);
    return null;
  }
};

module.exports = mongoose.model("Notification", notificationSchema);
