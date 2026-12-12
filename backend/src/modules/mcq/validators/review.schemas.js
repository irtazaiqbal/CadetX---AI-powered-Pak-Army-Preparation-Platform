const { z } = require('zod');

const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid ID.');
const emptyToNull = z.literal('').transform(() => null);

const updateMcqSchema = z.object({
  questionText: z.string().trim().min(1, 'Question text cannot be empty.').max(5000).optional(),
  options: z.array(z.object({
    key: z.enum(['A', 'B', 'C', 'D']),
    text: z.string().max(2000)
  })).max(4).optional(),
  correctAnswer: z.union([z.enum(['A', 'B', 'C', 'D']), z.null(), emptyToNull]).optional(),
  explanation: z.string().max(5000).optional(),
  difficulty: z.enum(['easy', 'medium', 'hard', 'unclassified']).optional(),
  questionType: z.enum(['text', 'image', 'mixed']).optional(),
  subcategory: z.union([objectId, z.null(), emptyToNull]).optional()
});

const rejectSchema = z.object({
  reason: z.string().trim().min(1, 'A rejection reason is required.').max(1000)
});

const approveAllSchema = z.object({
  documentId: z.union([objectId, z.null(), emptyToNull]).optional()
});

module.exports = { updateMcqSchema, rejectSchema, approveAllSchema };
