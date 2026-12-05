const mongoose = require('mongoose');

const attemptItemSchema = new mongoose.Schema(
  {
    question: { type: mongoose.Schema.Types.ObjectId, ref: 'Question', required: true },
    selectedOption: { type: String, enum: ['A', 'B', 'C', 'D', null], default: null },
    correctAnswer: { type: String, enum: ['A', 'B', 'C', 'D'], required: true },
    isCorrect: { type: Boolean, required: true }
  },
  { _id: false }
);

const practiceAttemptSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    section: { type: String, required: true, default: 'general-knowledge', index: true },
    sectionLabel: { type: String, required: true, default: 'General Knowledge' },
    moduleNumber: { type: Number, min: 1, default: 1, index: true },
    moduleTitle: { type: String, default: 'Module 1' },
    totalQuestions: { type: Number, required: true, min: 1 },
    answeredCount: { type: Number, required: true, min: 0 },
    correctCount: { type: Number, required: true, min: 0 },
    score: { type: Number, required: true, min: 0, max: 100 },
    accuracy: { type: Number, required: true, min: 0, max: 100 },
    durationSeconds: { type: Number, default: 0, min: 0 },
    items: { type: [attemptItemSchema], default: [] }
  },
  { timestamps: true }
);

practiceAttemptSchema.index({ user: 1, createdAt: -1 });
practiceAttemptSchema.index({ user: 1, section: 1, moduleNumber: 1, createdAt: -1 });

module.exports = mongoose.model('PracticeAttempt', practiceAttemptSchema);
