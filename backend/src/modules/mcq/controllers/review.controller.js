const MCQImport = require('../models/MCQImport');
const ReviewLog = require('../models/ReviewLog');
const Question = require('../models/Question');
const PDFDocument = require('../models/PDFDocument');
const Category = require('../models/Category');
const { validateMCQ } = require('../validators/mcq.validator');
const HttpError = require('../../../shared/utils/httpError');
const audit = require('../../../shared/utils/audit');

const REVIEWABLE = ['pending', 'needs_correction'];

function parsePaging(query) {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 20));
  return { page, limit };
}

// A document is "completed" once none of its MCQs are waiting for review.
async function refreshDocumentStatus(documentId) {
  const waiting = await MCQImport.exists({ document: documentId, status: { $in: REVIEWABLE } });
  await PDFDocument.updateOne(
    { _id: documentId, status: { $in: ['review', 'completed'] } },
    { status: waiting ? 'review' : 'completed' }
  );
}

async function assertSubcategory(categoryId, subcategoryId) {
  if (!subcategoryId) return;
  const sub = await Category.findOne({ _id: subcategoryId, parent: categoryId, isActive: true });
  if (!sub) throw new HttpError(400, 'Invalid subcategory for this category.');
}

// Shared atomic approval helper used by both single and bulk approval.
async function approveSingleRecord(mcq, adminId) {
  const validation = validateMCQ(mcq);
  if (!validation.isValid) {
    const err = new HttpError(400, 'Cannot approve an invalid MCQ: ' + validation.errors.join(' '));
    err.details = validation.errors;
    throw err;
  }

  const category = await Category.findOne({ _id: mcq.category, isActive: true });
  if (!category) throw new HttpError(400, 'Category is inactive or missing.');
  await assertSubcategory(mcq.category, mcq.subcategory);

  const previousStatus = mcq.status;
  const claimed = await MCQImport.findOneAndUpdate(
    { _id: mcq._id, status: previousStatus },
    { $set: { status: 'approved', reviewedBy: adminId, reviewedAt: new Date() } },
    { new: true }
  );
  if (!claimed) throw new HttpError(409, 'This MCQ was already reviewed by someone else.');

  let question;
  try {
    question = await Question.create({
      questionText: claimed.questionText,
      options: claimed.options,
      correctAnswer: claimed.correctAnswer,
      explanation: claimed.explanation,
      category: claimed.category,
      subcategory: claimed.subcategory,
      difficulty: claimed.difficulty,
      questionType: claimed.questionType,
      source: {
        document: claimed.document,
        pageNumber: claimed.source.pageNumber,
        originalQuestionNumber: claimed.source.originalQuestionNumber
      },
      importRecord: claimed._id,
      approvedBy: adminId,
      createdBy: adminId,
      status: 'published'
    });
  } catch (error) {
    await MCQImport.updateOne(
      { _id: claimed._id },
      { $set: { status: previousStatus, reviewedBy: null }, $unset: { reviewedAt: 1 } }
    );
    throw error;
  }

  claimed.publishedQuestion = question._id;
  await claimed.save();

  await ReviewLog.create({
    importRecord: claimed._id,
    admin: adminId,
    action: 'approved',
    newData: { publishedQuestion: question._id }
  });
  await PDFDocument.updateOne({ _id: claimed.document }, { $inc: { approvedCount: 1 } });

  return { question, documentId: claimed.document };
}

async function getPendingMCQs(req, res, next) {
  try {
    const { page, limit } = parsePaging(req.query);
    const filter = { status: { $in: REVIEWABLE } };
    if (req.query.documentId) filter.document = req.query.documentId;

    const [questions, total] = await Promise.all([
      MCQImport.find(filter)
        .populate('category', 'name slug')
        .populate('subcategory', 'name slug')
        .populate('document', 'title originalName')
        .sort({ createdAt: 1, _id: 1 })
        .skip((page - 1) * limit)
        .limit(limit),
      MCQImport.countDocuments(filter)
    ]);

    res.json({ questions, total, page, pages: Math.ceil(total / limit) });
  } catch (error) {
    next(error);
  }
}

async function getStats(req, res, next) {
  try {
    const [materials, pendingReview, approved, rejected] = await Promise.all([
      PDFDocument.countDocuments(),
      MCQImport.countDocuments({ status: { $in: REVIEWABLE } }),
      Question.countDocuments({ status: 'published' }),
      MCQImport.countDocuments({ status: 'rejected' })
    ]);
    res.json({ materials, pendingReview, approved, rejected });
  } catch (error) {
    next(error);
  }
}

async function updateMCQ(req, res, next) {
  try {
    const mcq = await MCQImport.findOne({ _id: req.params.id, status: { $in: REVIEWABLE } });
    if (!mcq) return res.status(404).json({ message: 'Editable MCQ not found.' });

    const oldData = mcq.toObject();

    for (const field of ['questionText', 'options', 'correctAnswer', 'explanation', 'difficulty', 'subcategory', 'questionType']) {
      if (req.body[field] !== undefined) mcq[field] = req.body[field];
    }

    await assertSubcategory(mcq.category, mcq.subcategory);

    const validation = validateMCQ(mcq);
    mcq.validation = validation;
    mcq.status = validation.isValid ? 'pending' : 'needs_correction';
    await mcq.save();

    await ReviewLog.create({
      importRecord: mcq._id,
      admin: req.user._id,
      action: 'edited',
      oldData,
      newData: mcq.toObject()
    });

    await mcq.populate([
      { path: 'category', select: 'name slug' },
      { path: 'subcategory', select: 'name slug' },
      { path: 'document', select: 'title originalName' }
    ]);

    res.json({ message: 'MCQ updated.', mcq });
  } catch (error) {
    next(error);
  }
}

async function approveMCQ(req, res, next) {
  try {
    const mcq = await MCQImport.findOne({ _id: req.params.id, status: { $in: REVIEWABLE } });
    if (!mcq) return res.status(404).json({ message: 'Reviewable MCQ not found.' });

    const { question, documentId } = await approveSingleRecord(mcq, req.user._id);
    await refreshDocumentStatus(documentId);

    res.json({ message: 'MCQ approved and published.', questionId: question._id });
  } catch (error) {
    if (error.details) {
      return res.status(error.status || 400).json({ message: error.message, errors: error.details });
    }
    next(error);
  }
}

async function approveAllMCQs(req, res, next) {
  try {
    const filter = { status: { $in: REVIEWABLE } };
    if (req.body?.documentId) filter.document = req.body.documentId;

    const pending = await MCQImport.find(filter).sort({ createdAt: 1, _id: 1 });
    if (pending.length === 0) {
      return res.status(404).json({ message: 'No pending MCQs found to approve.' });
    }

    let approvedCount = 0;
    let skippedInvalidCount = 0;
    let skippedConflictCount = 0;
    const touchedDocs = new Set();

    for (const mcq of pending) {
      const validation = validateMCQ(mcq);
      if (!validation.isValid) {
        skippedInvalidCount += 1;
        continue;
      }

      try {
        const { documentId } = await approveSingleRecord(mcq, req.user._id);
        approvedCount += 1;
        if (documentId) touchedDocs.add(String(documentId));
      } catch (err) {
        if (err.status === 409) {
          skippedConflictCount += 1;
        } else if (err.status === 400) {
          skippedInvalidCount += 1;
        } else {
          throw err;
        }
      }
    }

    await Promise.all([...touchedDocs].map(docId => refreshDocumentStatus(docId)));
    await audit(req, 'MCQ_BULK_APPROVED', req.user._id, {
      documentId: req.body?.documentId || null,
      totalFound: pending.length,
      approvedCount,
      skippedInvalidCount
    });

    const parts = [`Approved and published ${approvedCount} ${approvedCount === 1 ? 'MCQ' : 'MCQs'}.`];
    if (skippedInvalidCount > 0) {
      parts.push(`${skippedInvalidCount} invalid ${skippedInvalidCount === 1 ? 'MCQ was' : 'MCQs were'} skipped and still need correction.`);
    }
    if (skippedConflictCount > 0) {
      parts.push(`${skippedConflictCount} already reviewed by another admin.`);
    }

    res.json({
      message: parts.join(' '),
      totalFound: pending.length,
      approvedCount,
      skippedInvalidCount,
      skippedConflictCount
    });
  } catch (error) {
    next(error);
  }
}

async function rejectMCQ(req, res, next) {
  try {
    const reason = req.body.reason;

    const mcq = await MCQImport.findOneAndUpdate(
      { _id: req.params.id, status: { $in: REVIEWABLE } },
      { $set: { status: 'rejected', reviewedBy: req.user._id, reviewedAt: new Date(), rejectionReason: reason } },
      { new: true }
    );
    if (!mcq) return res.status(404).json({ message: 'Reviewable MCQ not found.' });

    await Promise.all([
      ReviewLog.create({ importRecord: mcq._id, admin: req.user._id, action: 'rejected', reason }),
      PDFDocument.updateOne({ _id: mcq.document }, { $inc: { rejectedCount: 1 } })
    ]);
    await refreshDocumentStatus(mcq.document);

    res.json({ message: 'MCQ rejected.' });
  } catch (error) {
    next(error);
  }
}

module.exports = { getPendingMCQs, getStats, updateMCQ, approveMCQ, approveAllMCQs, rejectMCQ, refreshDocumentStatus };
