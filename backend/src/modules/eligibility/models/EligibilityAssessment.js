const mongoose = require('mongoose');

const checkResultSchema = new mongoose.Schema(
  {
    key: { type: String, required: true },
    label: { type: String, required: true },
    status: { type: String, enum: ['Passed', 'Failed'], required: true },
    detail: { type: String, default: '' }
  },
  { _id: false }
);

const eligibilityAssessmentSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },

    dateOfBirth: { type: Date, required: true },
    gender: { type: String, required: true },
    maritalStatus: { type: String, required: true },
    nationality: { type: String, required: true },
    domicile: { type: String, required: true },
    educationLevel: { type: String, required: true },
    obtainedMarks: { type: Number, required: true },
    totalMarks: { type: Number, required: true },
    heightCm: { type: Number, required: true },
    weightKg: { type: Number, required: true },
    issbRejectionCount: { type: Number, required: true, min: 0 },
    previousAcademyWithdrawal: { type: Boolean, required: true },

    computed: {
      cutoffDate: { type: Date, required: true },
      ageYears: { type: Number, required: true },
      ageMonths: { type: Number, required: true },
      ageLabel: { type: String, required: true },
      educationPercentage: { type: Number, required: true },
      bmi: { type: Number, required: true },
      overallStatus: {
        type: String,
        enum: ['Eligible', 'Not Eligible'],
        required: true
      },
      summaryText: { type: String, required: true },
      checks: { type: [checkResultSchema], default: [] }
    }
  },
  { timestamps: true }
);

eligibilityAssessmentSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model('EligibilityAssessment', eligibilityAssessmentSchema);
