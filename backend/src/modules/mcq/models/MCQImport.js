const mongoose = require("mongoose");

const optionSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      enum: ["A", "B", "C", "D"],
      required: true
    },
    // May be empty while an admin is editing; validateMCQ() reports empty options as errors.
    text: {
      type: String,
      default: '',
      trim: true
    }
  },
  { _id: false }
);

const mcqImportSchema = new mongoose.Schema(
  {
    document: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "PDFDocument",
      required: true
    },

    questionText: {
      type: String,
      required: true
    },

    options: {
      type: [optionSchema],
      default: []
    },

    correctAnswer: {
      type: String,
      enum: ["A", "B", "C", "D", null],
      default: null
    },

    explanation: {
      type: String,
      default: ""
    },

    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      required: true
    },

    subcategory: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      default: null
    },

    difficulty: {
      type: String,
      enum: ["easy", "medium", "hard", "unclassified"],
      default: "unclassified"
    },

    questionType: {
      type: String,
      enum: ["text", "image", "mixed"],
      default: "text"
    },

    source: {
      pageNumber: Number,
      originalQuestionNumber: String
    },

    validation: {
      isValid: { type: Boolean, default: false },
      errors: [String],
      warnings: [String]
    },

    status: {
      type: String,
      enum: [
        "pending",
        "approved",
        "rejected",
        "needs_correction"
      ],
      default: "pending"
    },

    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    },

    reviewedAt: Date,

    rejectionReason: String,

    publishedQuestion: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Question",
      default: null
    }
  },
  { timestamps: true }
);

mcqImportSchema.index({
  document: 1,
  "source.pageNumber": 1
});

mcqImportSchema.index({
  status: 1,
  createdAt: -1
});

module.exports = mongoose.model(
  "MCQImport",
  mcqImportSchema
);
