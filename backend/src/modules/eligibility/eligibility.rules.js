// PMA Long Course automatic eligibility rules & cutoff calculation.

const DEFAULT_CUTOFF_ISO = process.env.PMA_CUTOFF_DATE || '2026-11-01';

const PMA_STANDARDS = {
  minAgeYears: 17,
  maxAgeInterYears: 22,
  maxAgeGradYears: 24,
  minEducationPercent: 55,
  minHeightCm: 162.5,
  minBmi: 17.5,
  maxBmi: 25.5,
  maxAllowedIssbRejections: 1 // 2 or more ISSB rejections disqualify
};

function getAdvertisementCutoffDate() {
  const parsed = new Date(DEFAULT_CUTOFF_ISO);
  if (!Number.isNaN(parsed.getTime())) return parsed;
  return new Date('2026-11-01T00:00:00Z');
}

function calculateAge(dobInput, cutoffDate) {
  const dob = new Date(dobInput);
  let years = cutoffDate.getUTCFullYear() - dob.getUTCFullYear();
  let months = cutoffDate.getUTCMonth() - dob.getUTCMonth();
  if (cutoffDate.getUTCDate() < dob.getUTCDate()) months -= 1;
  if (months < 0) {
    years -= 1;
    months += 12;
  }
  return {
    ageYears: years,
    ageMonths: months,
    ageLabel: `${years} yrs ${months} mos`
  };
}

function round1(value) {
  return Math.round(value * 10) / 10;
}

function evaluateEligibility(data) {
  const cutoffDate = getAdvertisementCutoffDate();
  const cutoffLabel = cutoffDate.toISOString().slice(0, 10);

  // 1. Age
  const { ageYears, ageMonths, ageLabel } = calculateAge(data.dateOfBirth, cutoffDate);
  const ageDecimal = ageYears + ageMonths / 12;
  const isGraduate =
    data.educationLevel === 'Bachelor (2-Year)' ||
    data.educationLevel === 'Bachelor (4-Year / BS)' ||
    data.educationLevel === 'Master / MPhil';
  const maxAge = isGraduate ? PMA_STANDARDS.maxAgeGradYears : PMA_STANDARDS.maxAgeInterYears;
  const agePassed = ageDecimal >= PMA_STANDARDS.minAgeYears && ageDecimal <= maxAge;

  // 2. Gender (PMA Long Course requires Male)
  const genderPassed = data.gender === 'Male';

  // 3. Marital Status (PMA Long Course requires Unmarried)
  const maritalPassed = data.maritalStatus === 'Unmarried';

  // 4. Nationality
  const nationalityPassed = data.nationality === 'Pakistani' || data.nationality === 'Dual National';

  // 5. Education (Level >= Intermediate and percentage >= 55%)
  const educationPercentage = round1((data.obtainedMarks / data.totalMarks) * 100);
  const hasMinQualification = data.educationLevel !== 'Matric';
  const educationPassed = hasMinQualification && educationPercentage >= PMA_STANDARDS.minEducationPercent;

  // 6. Height (minimum 162.5 cm)
  const heightPassed = data.heightCm >= PMA_STANDARDS.minHeightCm;

  // 7. Weight / BMI standard
  const heightM = data.heightCm / 100;
  const bmi = round1(data.weightKg / (heightM * heightM));
  const weightPassed = bmi >= PMA_STANDARDS.minBmi && bmi <= PMA_STANDARDS.maxBmi;

  // 8. ISSB History (max 1 previous rejection allowed; 2+ rejections ineligible)
  const issbPassed = data.issbRejectionCount <= PMA_STANDARDS.maxAllowedIssbRejections;

  // 9. Academy History (no previous military academy withdrawal)
  const academyPassed = !data.previousAcademyWithdrawal;

  const checks = [
    {
      key: 'age',
      label: 'Age',
      status: agePassed ? 'Passed' : 'Failed',
      detail: agePassed
        ? `${ageLabel} as of ${cutoffLabel} (allowed ${PMA_STANDARDS.minAgeYears}–${maxAge} yrs).`
        : `${ageLabel} as of ${cutoffLabel} is outside ${PMA_STANDARDS.minAgeYears}–${maxAge} yrs.`
    },
    {
      key: 'gender',
      label: 'Gender',
      status: genderPassed ? 'Passed' : 'Failed',
      detail: genderPassed
        ? 'Meets PMA Long Course requirement (Male).'
        : 'PMA Long Course is open to Male candidates only.'
    },
    {
      key: 'maritalStatus',
      label: 'Marital Status',
      status: maritalPassed ? 'Passed' : 'Failed',
      detail: maritalPassed
        ? 'Meets unmarried requirement.'
        : 'PMA Long Course requires unmarried candidates.'
    },
    {
      key: 'nationality',
      label: 'Nationality',
      status: nationalityPassed ? 'Passed' : 'Failed',
      detail:
        data.nationality === 'Dual National'
          ? 'Accepted subject to surrendering foreign nationality before commissioning.'
          : nationalityPassed
            ? 'Pakistani citizenship verified.'
            : 'Pakistani nationality is required.'
    },
    {
      key: 'education',
      label: 'Education',
      status: educationPassed ? 'Passed' : 'Failed',
      detail: !hasMinQualification
        ? 'Minimum Intermediate qualification is required.'
        : educationPassed
          ? `${educationPercentage}% (${data.obtainedMarks}/${data.totalMarks}) meets minimum ${PMA_STANDARDS.minEducationPercent}%.`
          : `${educationPercentage}% (${data.obtainedMarks}/${data.totalMarks}) is below minimum ${PMA_STANDARDS.minEducationPercent}%.`
    },
    {
      key: 'height',
      label: 'Height',
      status: heightPassed ? 'Passed' : 'Failed',
      detail: heightPassed
        ? `${data.heightCm} cm meets minimum ${PMA_STANDARDS.minHeightCm} cm.`
        : `${data.heightCm} cm is below minimum ${PMA_STANDARDS.minHeightCm} cm.`
    },
    {
      key: 'weight',
      label: 'Weight',
      status: weightPassed ? 'Passed' : 'Failed',
      detail: weightPassed
        ? `${data.weightKg} kg (BMI ${bmi}) within standard ${PMA_STANDARDS.minBmi}–${PMA_STANDARDS.maxBmi} range.`
        : `${data.weightKg} kg (BMI ${bmi}) outside standard ${PMA_STANDARDS.minBmi}–${PMA_STANDARDS.maxBmi} range.`
    },
    {
      key: 'issbHistory',
      label: 'ISSB History',
      status: issbPassed ? 'Passed' : 'Failed',
      detail: issbPassed
        ? `${data.issbRejectionCount} rejection(s) — within permissible limit.`
        : `${data.issbRejectionCount} rejections exceed the maximum permissible ISSB attempts.`
    },
    {
      key: 'academyHistory',
      label: 'Academy History',
      status: academyPassed ? 'Passed' : 'Failed',
      detail: academyPassed
        ? 'No previous military academy withdrawal.'
        : 'Previous withdrawal from a military academy is disqualifying.'
    }
  ];

  const allPassed = checks.every(c => c.status === 'Passed');

  return {
    cutoffDate,
    ageYears,
    ageMonths,
    ageLabel,
    educationPercentage,
    bmi,
    overallStatus: allPassed ? 'Eligible' : 'Not Eligible',
    summaryText: allPassed ? 'Meets basic criteria.' : 'Fails a mandatory criterion.',
    checks
  };
}

module.exports = { PMA_STANDARDS, evaluateEligibility };
