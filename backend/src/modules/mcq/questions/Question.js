
const mongoose = require("mongoose");

const optionSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      enum: ["A", "B", "C", "D"],
      required: true
    },
    text: {
      type: String,
      required: true
    }
  },
  { _id: false }
);

const questionSchema = new mongoose.Schema(
  {
    questionText: {
      type: String,
      required: true,
      trim: true
    },

    options: {
      type: [optionSchema],
      validate: {
        validator: function (options) {
          return (
            options.length === 4 &&
            ["A", "B", "C", "D"].every(
              key => options.some(option => option.key === key)
            )
          );
        },
        message: "Exactly four unique options A-D are required."
      }
    },

    correctAnswer: {
      type: String,
      enum: ["A", "B", "C", "D"],
      required: true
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
      document: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "PDFDocument"
      },
      pageNumber: Number,
      originalQuestionNumber: String
    },

    importRecord: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "MCQImport",
      required: true,
      unique: true
    },

    status: {
      type: String,
      enum: ["published", "archived"],
      default: "published"
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User"
    },

    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    }
  },
  { timestamps: true }
);

questionSchema.index({
  category: 1,
  subcategory: 1,
  difficulty: 1,
  status: 1
});

module.exports = mongoose.model(
  "Question",
  questionSchema
);
