const mongoose = require("mongoose");

const PIPELINE_STAGES = [
  "New Opportunity",
  "Qualified",
  "Proposal Sent",
  "Negotiation",
  "Won",
  "Lost",
];

const STAGE_PROBABILITY = {
  "New Opportunity": 10,
  Qualified: 30,
  "Proposal Sent": 55,
  Negotiation: 75,
  Won: 100,
  Lost: 0,
};

const dealSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Deal title is required"],
      trim: true,
    },
    contact: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Contact",
    },
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Company",
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Deal owner is required"],
    },
    stage: {
      type: String,
      enum: { values: PIPELINE_STAGES, message: "Invalid pipeline stage" },
      default: "New Opportunity",
    },
    value: {
      type: Number,
      required: [true, "Deal value is required"],
      min: [0, "Deal value cannot be negative"],
    },
    expectedCloseDate: { type: Date },
    probability: { type: Number, default: 10, min: 0, max: 100 },
    products: [{ type: String, trim: true }],
    notes: { type: String, trim: true },
    lostReason: {
      type: String,
      trim: true,
      // Required only when stage is Lost - enforced in controller + pre-validate
    },
    actualCloseDate: { type: Date },
    // Every stage change is recorded here
    stageHistory: [
      {
        stage: { type: String, required: true },
        at: { type: Date, default: Date.now },
        by: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
      },
    ],
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
    },
  }
);

// Business rules: Lost requires a reason, Won requires an actual close date
dealSchema.pre("validate", async function () {
  if (this.stage === "Lost" && !this.lostReason) {
    this.invalidate("lostReason", "A lost reason is required when a deal is marked Lost");
  }
  if (this.stage === "Won" && !this.actualCloseDate) {
    this.invalidate(
      "actualCloseDate",
      "An actual close date is required when a deal is marked Won"
    );
  }
});

dealSchema.statics.PIPELINE_STAGES = PIPELINE_STAGES;
dealSchema.statics.STAGE_PROBABILITY = STAGE_PROBABILITY;

module.exports = mongoose.model("Deal", dealSchema);
