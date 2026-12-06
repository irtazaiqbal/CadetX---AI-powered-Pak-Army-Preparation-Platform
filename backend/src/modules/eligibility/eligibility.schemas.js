const { z } = require('zod');

const evaluateEligibilitySchema = z
  .object({
    dateOfBirth: z.string().refine(val => !Number.isNaN(Date.parse(val)), 'Please enter a valid date of birth.'),
    gender: z.enum(['Male', 'Female']),
    maritalStatus: z.enum(['Unmarried', 'Married', 'Divorced / Widowed']),
    nationality: z.enum(['Pakistani', 'Dual National', 'Foreign National']),
    domicile: z.string().trim().min(2, 'Domicile is required.').max(80),
    educationLevel: z.enum([
      'Matric',
      'Intermediate (FSc / FA / ICS / I.Com)',
      'Bachelor (2-Year)',
      'Bachelor (4-Year / BS)',
      'Master / MPhil'
    ]),
    obtainedMarks: z.number().min(0, 'Obtained marks cannot be negative.').max(10000),
    totalMarks: z.number().min(1, 'Total marks must be greater than 0.').max(10000),
    heightCm: z.number().min(100, 'Enter valid height in cm.').max(250),
    weightKg: z.number().min(30, 'Enter valid weight in kg.').max(200),
    issbRejectionCount: z.number().int().min(0, 'ISSB rejections cannot be negative.').max(10),
    previousAcademyWithdrawal: z.boolean()
  })
  .refine(data => data.obtainedMarks <= data.totalMarks, {
    message: 'Obtained marks cannot exceed total marks.',
    path: ['obtainedMarks']
  });

module.exports = { evaluateEligibilitySchema };
