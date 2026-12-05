const { z } = require('zod');

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

const submitGKSchema = z.object({
  moduleNumber: z.number().int().min(1).optional().default(1),
  answers: z
    .array(
      z.object({
        questionId: z.string().regex(objectIdRegex, 'Invalid question ID.'),
        selectedOption: z.enum(['A', 'B', 'C', 'D']).nullable().optional().default(null)
      })
    )
    .min(1, 'At least one question is required to submit.')
    .max(10, 'Practice module cannot exceed 10 questions.'),
  durationSeconds: z.number().int().min(0).max(86400).optional().default(0)
});

module.exports = { submitGKSchema };
