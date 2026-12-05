const REQUIRED_KEYS = ['A', 'B', 'C', 'D'];

function validateMCQ(mcq) {
  const errors = [];
  const warnings = [];

  if (!mcq.questionText?.trim()) {
    errors.push('Question text is missing.');
  }

  if (!Array.isArray(mcq.options)) {
    errors.push('Options must be an array.');
  } else {
    const keys = mcq.options.map(option => option.key);
    const texts = mcq.options.map(option => (option.text || '').trim());

    if (
      keys.length !== 4 ||
      new Set(keys).size !== 4 ||
      !REQUIRED_KEYS.every(key => keys.includes(key))
    ) {
      errors.push('Exactly four unique options A, B, C, D are required.');
    }

    if (texts.some(text => !text)) {
      errors.push('One or more options are empty.');
    }

    if (new Set(texts.map(text => text.toLowerCase())).size !== texts.length) {
      warnings.push('Duplicate option text detected.');
    }
  }

  if (!REQUIRED_KEYS.includes(mcq.correctAnswer)) {
    errors.push('Correct answer is missing or invalid.');
  } else if (!mcq.options?.some(option => option.key === mcq.correctAnswer && option.text?.trim())) {
    errors.push('Correct answer does not reference an available option.');
  }

  if (!mcq.source?.pageNumber || mcq.source.pageNumber < 1) {
    errors.push('Source page number is missing.');
  }

  return { isValid: errors.length === 0, errors, warnings };
}

module.exports = { validateMCQ };
