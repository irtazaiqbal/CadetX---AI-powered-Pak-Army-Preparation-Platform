const mongoose = require('mongoose');

// One AI-generated personalised fitness plan. Inputs and the rule-based readiness are stored with it,
// so a plan can always be explained later (what the candidate entered and why the plan focuses where it does).
const fitnessPlanSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  inputs: { type: mongoose.Schema.Types.Mixed, required: true },
  readiness: { type: mongoose.Schema.Types.Mixed, required: true },
  plan: { type: mongoose.Schema.Types.Mixed, required: true },
  aiModel: { type: String, required: true }
}, { timestamps: true });

fitnessPlanSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model('FitnessPlan', fitnessPlanSchema);
