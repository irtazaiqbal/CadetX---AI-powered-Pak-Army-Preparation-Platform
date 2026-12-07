const {
  PRACTICE_BATCH_SIZE,
  getNextSectionBatch,
  gradeAndSaveSectionAttempt,
  getCandidateSummary
} = require('../practice.service');

const getNextAcademicBatch = (userId, batchSize = PRACTICE_BATCH_SIZE) =>
  getNextSectionBatch(userId, 'academic', batchSize);

const gradeAndSaveAcademicAttempt = ({ userId, answers, durationSeconds = 0 }) =>
  gradeAndSaveSectionAttempt({ userId, sectionKey: 'academic', answers, durationSeconds });

module.exports = {
  PRACTICE_BATCH_SIZE,
  getNextAcademicBatch,
  gradeAndSaveAcademicAttempt,
  getCandidateSummary
};
