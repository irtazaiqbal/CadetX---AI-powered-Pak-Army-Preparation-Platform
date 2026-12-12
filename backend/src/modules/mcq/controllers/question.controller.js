const mongoose = require('mongoose');
const Question = require('../models/Question');
const MCQImport = require('../models/MCQImport');
const PDFDocument = require('../models/PDFDocument');
const audit = require('../../../shared/utils/audit');

const escapeRegex = text => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

async function getQuestions(req, res, next) {
  try {
    const { category, subcategory, difficulty, search } = req.query;
    const filter = { status: 'published' };

    for (const [field, value] of [['category', category], ['subcategory', subcategory]]) {
      if (!value) continue;
      if (!mongoose.isValidObjectId(value)) return res.status(400).json({ message: `Invalid ${field}.` });
      filter[field] = value;
    }
    if (difficulty) filter.difficulty = String(difficulty);

    if (typeof search === 'string' && search.trim()) {
      // Escaped so user input cannot craft an expensive regular expression.
      filter.questionText = { $regex: escapeRegex(search.trim()), $options: 'i' };
    }

    const pageNumber = Math.max(1, parseInt(req.query.page, 10) || 1);
    const pageSize = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20));

    const [questions, total] = await Promise.all([
      Question.find(filter)
        .populate('category', 'name slug')
        .populate('subcategory', 'name slug')
        .populate('approvedBy', 'name')
        .sort({ createdAt: -1 })
        .skip((pageNumber - 1) * pageSize)
        .limit(pageSize),
      Question.countDocuments(filter)
    ]);

    res.json({ questions, total, page: pageNumber, pages: Math.ceil(total / pageSize) });
  } catch (error) {
    next(error);
  }
}

async function deleteQuestion(req, res, next) {
  try {
    const question = await Question.findById(req.params.id);
    if (!question) return res.status(404).json({ message: 'Question not found.' });

    await Question.deleteOne({ _id: question._id });

    if (question.importRecord) {
      await MCQImport.updateOne(
        { _id: question.importRecord },
        { $set: { publishedQuestion: null } }
      );
    }

    if (question.source?.document) {
      const remainingApproved = await Question.countDocuments({
        'source.document': question.source.document,
        status: 'published'
      });
      await PDFDocument.updateOne(
        { _id: question.source.document },
        { $set: { approvedCount: remainingApproved } }
      );
    }

    await audit(req, 'QUESTION_DELETED', req.user._id, {
      questionId: question._id,
      category: question.category
    });

    res.json({ message: 'Question deleted from question bank.' });
  } catch (error) {
    next(error);
  }
}

module.exports = { getQuestions, deleteQuestion };
