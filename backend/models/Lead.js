const mongoose = require("mongoose");

const leadSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Lead name is required"],
      trim: true,
    },
    company: { type: String, trim: true },
    contact: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Contact",
    },
    email: {
      type: String,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, "Please provide a valid email address"],
    },
    phone: { type: String, trim: true },
    source: {
      type: String,
      enum: {
        values: ["Website", "Referral", "Cold Call", "Campaign", "Social Media", "Walk-in", "Other"],
        message: "Invalid lead source",
      },
      default: "Other",
    },
    interest: { type: String, trim: true },
    estimatedValue: { type: Number, default: 0, min: 0 },
    notes: { type: String, trim: true },
    priority: {
      type: String,
      enum: ["Low", "Medium", "High", "Urgent"],
      default: "Medium",
    },
    status: {
      type: String,
      enum: ["New", "Contacted", "Qualified", "Unqualified", "Converted"],
      default: "New",
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    // Full assignment history preserved on reassignment
    assignmentHistory: [
      {
        fromUser: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        toUser: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        at: { type: Date, default: Date.now },
      },
    ],
    isArchived: { type: Boolean, default: false },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Lead", leadSchema);
