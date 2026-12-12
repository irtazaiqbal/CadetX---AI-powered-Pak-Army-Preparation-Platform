const { z } = require('zod');

const updateRoleSchema = z.object({ role: z.enum(['candidate', 'admin', 'reviewer']) });
const updateStatusSchema = z.object({ isActive: z.boolean() });

module.exports = { updateRoleSchema, updateStatusSchema };
