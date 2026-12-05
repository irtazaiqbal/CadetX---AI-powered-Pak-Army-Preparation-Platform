
const mongoose = require("mongoose");

const pdfDocumentSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true
    },

    originalName: {
      type: String,
      required: true
    },

    filePath: {
      type: String,
      required: true,
      select: false
    },

    fileHash: {
      type: String,
      required: true,
      unique: true
    },

    fileSize: Number,

    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      required: true
    },

    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    status: {
      type: String,
      enum: [
        "uploaded",
        "processing",
        "review",
        "completed",
        "failed"
      ],
      default: "uploaded"
    },

    totalPages: {
      type: Number,
      default: 0
    },

    extractedCount: {
      type: Number,
      default: 0
    },

    approvedCount: {
      type: Number,
      default: 0
    },

    rejectedCount: {
      type: Number,
      default: 0
    },

    processingError: String
  },
  { timestamps: true }
);

module.exports = mongoose.model(
  "PDFDocument",
  pdfDocumentSchema
);
