const { z } = require('zod');

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

const submitAcademicSchema = z.object({
  answers: z
    .array(
      z.object({
        questionId: z.string().regex(objectIdRegex, 'Invalid question ID.'),
        selectedOption: z.enum(['A', 'B', 'C', 'D']).nullable().optional().default(null)
      })
    )
    .min(1, 'At least one question is required to submit.')
    .max(15, 'Practice session cannot exceed 15 questions.'),
  durationSeconds: z.number().int().min(0).max(86400).optional().default(0)
});

module.exports = { submitAcademicSchema };
