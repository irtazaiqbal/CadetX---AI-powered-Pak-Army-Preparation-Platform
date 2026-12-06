export const GENDERS = ['Male', 'Female'];

export const MARITAL_STATUSES = ['Unmarried', 'Married', 'Divorced / Widowed'];

export const NATIONALITIES = ['Pakistani', 'Dual National', 'Foreign National'];

export const DOMICILES = [
  'Punjab',
  'Sindh (Urban)',
  'Sindh (Rural)',
  'Khyber Pakhtunkhwa',
  'Balochistan',
  'Islamabad (ICT)',
  'Azad Jammu & Kashmir (AJK)',
  'Gilgit-Baltistan'
];

export const EDUCATION_LEVELS = [
  'Intermediate (FSc / FA / ICS / I.Com)',
  'Bachelor (2-Year)',
  'Bachelor (4-Year / BS)',
  'Master / MPhil',
  'Matric'
];

export function buildInitialForm(existing) {
  if (existing) {
    return {
      dateOfBirth: existing.dateOfBirth ? String(existing.dateOfBirth).slice(0, 10) : '',
      gender: existing.gender || 'Male',
      maritalStatus: existing.maritalStatus || 'Unmarried',
      nationality: existing.nationality || 'Pakistani',
      domicile: existing.domicile || 'Punjab',
      educationLevel: existing.educationLevel || 'Intermediate (FSc / FA / ICS / I.Com)',
      obtainedMarks: existing.obtainedMarks ?? '',
      totalMarks: existing.totalMarks ?? '1100',
      heightCm: existing.heightCm ?? '',
      weightKg: existing.weightKg ?? '',
      issbRejectionCount: existing.issbRejectionCount ?? 0,
      previousAcademyWithdrawal: Boolean(existing.previousAcademyWithdrawal)
    };
  }

  return {
    dateOfBirth: '',
    gender: 'Male',
    maritalStatus: 'Unmarried',
    nationality: 'Pakistani',
    domicile: 'Punjab',
    educationLevel: 'Intermediate (FSc / FA / ICS / I.Com)',
    obtainedMarks: '',
    totalMarks: '1100',
    heightCm: '',
    weightKg: '',
    issbRejectionCount: 0,
    previousAcademyWithdrawal: false
  };
}
