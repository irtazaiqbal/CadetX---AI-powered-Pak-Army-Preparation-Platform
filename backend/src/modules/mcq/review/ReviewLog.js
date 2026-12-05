
const mongoose = require("mongoose");

const reviewLogSchema = new mongoose.Schema(
  {
    importRecord: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "MCQImport",
      required: true
    },

    admin: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    action: {
      type: String,
      enum: [
        "edited",
        "approved",
        "rejected",
        "needs_correction"
      ],
      required: true
    },

    oldData: mongoose.Schema.Types.Mixed,

    newData: mongoose.Schema.Types.Mixed,

    reason: String
  },
  { timestamps: true }
);

module.exports = mongoose.model(
  "ReviewLog",
  reviewLogSchema
);
