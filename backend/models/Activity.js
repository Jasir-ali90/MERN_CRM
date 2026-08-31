const mongoose = require("mongoose");

const activitySchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ["Call", "Meeting", "Email", "Note", "Task"],
      required: [true, "Activity type is required"],
    },
    subject: {
      type: String,
      required: [true, "Activity subject is required"],
      trim: true,
    },
    description: { type: String, trim: true },
    dateTime: {
      type: Date,
      required: [true, "Activity date/time is required"],
    },
    outcome: { type: String, trim: true },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    // Polymorphic link: activity can relate to a lead, contact, company or deal
    relatedModel: {
      type: String,
      enum: ["Lead", "Contact", "Company", "Deal"],
    },
    relatedId: {
      type: mongoose.Schema.Types.ObjectId,
      refPath: "relatedModel",
    },
    // Follow-up scheduling
    dueDate: { type: Date },
    reminder: { type: Boolean, default: false },
    isCompleted: { type: Boolean, default: false },
    completedAt: { type: Date },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Activity", activitySchema);
