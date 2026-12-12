const fs = require('fs/promises');
const mongoose = require('mongoose');

const PDFDocument = require('../models/PDFDocument');
const MCQImport = require('../models/MCQImport');
const ReviewLog = require('../models/ReviewLog');
const Question = require('../models/Question');
const Category = require('../models/Category');
const { extractMCQs, calculateHash } = require('../services/pdf-mcq.service');
const audit = require('../../../shared/utils/audit');

const discard = filePath => (filePath ? fs.unlink(filePath).catch(() => {}) : Promise.resolve());

async function looksLikePdf(filePath) {
  const handle = await fs.open(filePath, 'r');
  try {
    const { buffer } = await handle.read(Buffer.alloc(5), 0, 5, 0);
    return buffer.toString('latin1') === '%PDF-';
  } finally {
    await handle.close();
  }
}

async function uploadPDF(req, res, next) {
  let document;

  try {
    if (!req.file) return res.status(400).json({ message: 'Please select a PDF file.' });

    const title = (req.body.title || '').trim();
    const { categoryId } = req.body;

    if (!title || !categoryId) {
      await discard(req.file.path);
      return res.status(400).json({ message: 'Title and category are required.' });
    }

    const category = mongoose.isValidObjectId(categoryId)
      ? await Category.findOne({ _id: categoryId, isActive: true })
      : null;
    if (!category) {
      await discard(req.file.path);
      return res.status(400).json({ message: 'Invalid category.' });
    }

    if (!(await looksLikePdf(req.file.path))) {
      await discard(req.file.path);
      return res.status(400).json({ message: 'The selected file is not a valid PDF.' });
    }

    const fileHash = await calculateHash(req.file.path);
    const existing = await PDFDocument.findOne({ fileHash });
    if (existing) {
      if (existing.status === 'failed') {
        // An earlier attempt failed; clear it so the file can be processed again.
        await MCQImport.deleteMany({ document: existing._id });
        await existing.deleteOne();
      } else {
        await discard(req.file.path);
        return res.status(409).json({ message: 'This PDF has already been uploaded.', documentId: existing._id });
      }
    }

    let result;
    try {
      result = await extractMCQs(req.file.path);
    } catch (error) {
      console.error('PDF read error:', error.message);
      await discard(req.file.path);
      return res.status(422).json({ message: 'Could not read this PDF. It may be corrupted or password protected.' });
    }

    if (result.mcqs.length === 0) {
      await discard(req.file.path);
      return res.status(422).json({
        message: 'No MCQs were detected. Use a text-based (not scanned) PDF with numbered questions and options A, B, C, D.'
      });
    }

    document = await PDFDocument.create({
      title,
      originalName: req.file.originalname,
      filePath: req.file.path,
      fileHash,
      fileSize: req.file.size,
      category: category._id,
      uploadedBy: req.user._id,
      status: 'processing',
      totalPages: result.totalPages,
      extractedCount: result.totalMCQs
    });

    const imports = result.mcqs.map(mcq => {
      const errors = [...mcq.validation.errors];
      if (mcq.validationIssue) errors.push(mcq.validationIssue);
      const isValid = mcq.validation.isValid && !mcq.validationIssue;

      return {
        document: document._id,
        questionText: mcq.questionText,
        options: mcq.options,
        correctAnswer: mcq.correctAnswer,
        category: category._id,
        source: mcq.source,
        validation: { isValid, errors, warnings: mcq.validation.warnings },
        status: isValid ? 'pending' : 'needs_correction'
      };
    });

    await MCQImport.insertMany(imports);

    document.status = 'review';
    await document.save();

    return res.status(201).json({
      message: 'PDF processed. MCQs are ready for admin review.',
      documentId: document._id,
      totalPages: result.totalPages,
      extractedCount: result.totalMCQs,
      validCount: imports.filter(item => item.validation.isValid).length,
      needsCorrection: imports.filter(item => !item.validation.isValid).length
    });
  } catch (error) {
    if (document) {
      document.status = 'failed';
      document.processingError = error.message;
      await document.save().catch(() => {});
    }
    await discard(req.file?.path);
    next(error);
  }
}

async function getPDFDocuments(req, res, next) {
  try {
    const documents = await PDFDocument.find()
      .select('-filePath')
      .populate('category', 'name slug')
      .populate('uploadedBy', 'name email')
      .sort({ createdAt: -1 });

    res.json(documents);
  } catch (error) {
    next(error);
  }
}

async function deletePDFDocument(req, res, next) {
  try {
    const document = await PDFDocument.findById(req.params.id).select('+filePath');
    if (!document) return res.status(404).json({ message: 'Study material not found.' });

    const importIds = await MCQImport.find({ document: document._id }).distinct('_id');

    const [questionResult, importResult] = await Promise.all([
      Question.deleteMany({ 'source.document': document._id }),
      MCQImport.deleteMany({ document: document._id }),
      importIds.length ? ReviewLog.deleteMany({ importRecord: { $in: importIds } }) : Promise.resolve()
    ]);

    await document.deleteOne();
    await discard(document.filePath);

    await audit(req, 'PDF_DELETED', req.user._id, {
      documentId: document._id,
      title: document.title,
      removedImports: importResult.deletedCount || 0,
      removedQuestions: questionResult.deletedCount || 0
    });

    res.json({
      message: `Deleted "${document.title}".`,
      removedImports: importResult.deletedCount || 0,
      removedQuestions: questionResult.deletedCount || 0
    });
  } catch (error) {
    next(error);
  }
}

module.exports = { uploadPDF, getPDFDocuments, deletePDFDocument };
