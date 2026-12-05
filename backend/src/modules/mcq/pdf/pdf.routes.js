const express = require('express');
const upload = require('./pdf.upload');
const { uploadPDF, getPDFDocuments } = require('./pdf.controller');
const { requireAuth, requireRole } = require('../../../shared/middleware/auth');

const router = express.Router();

router.use(requireAuth, requireRole('admin'));

router.post('/upload', upload.single('pdf'), uploadPDF);
router.get('/documents', getPDFDocuments);

module.exports = router;
