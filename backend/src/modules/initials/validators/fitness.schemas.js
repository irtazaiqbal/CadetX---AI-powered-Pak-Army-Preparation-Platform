const { z } = require('zod');

const int = (min, max) => z.number().int().min(min).max(max);

// Inputs for a personalised fitness plan. Chosen from exercise-prescription practice (FITT: frequency,
// intensity, time, type), basic health screening (PAR-Q style), and the five PMA test events.
const generatePlanSchema = z.object({
  // About you (pre-filled from the latest Eligibility Check)
  age: int(15, 40),
  gender: z.enum(['Male', 'Female']),
  heightCm: z.number().min(120).max(230),
  weightKg: z.number().min(35).max(160),

  // Current results in the five PMA test events
  runSeconds: int(180, 1800).nullable(),          // 1.6 km time in seconds; null = cannot run it non-stop yet
  pushups: int(0, 200),                            // in 2 minutes
  situps: int(0, 200),                             // in 2 minutes
  chinups: int(0, 60),
  ditch: z.enum(['confident', 'unsure', 'never']),

  // Schedule and background
  weeksUntilTest: int(2, 16),
  daysPerWeek: int(3, 6),
  sessionMinutes: z.union([z.literal(30), z.literal(45), z.literal(60), z.literal(90)]),
  activityLevel: z.enum(['sedentary', 'light', 'moderate', 'active']),
  equipment: z.array(z.enum(['track', 'pullup_bar', 'gym', 'home'])).max(4).default([]),

  // Health & safety
  injuries: z.string().trim().max(300).default(''),
  medicalFlag: z.boolean()                         // heart condition / chest pain / dizziness / fainting
});

module.exports = { generatePlanSchema };
