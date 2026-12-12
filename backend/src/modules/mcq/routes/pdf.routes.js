const express = require('express');
const upload = require('../middleware/pdf.upload');
const { uploadPDF, getPDFDocuments, deletePDFDocument } = require('../controllers/pdf.controller');
const { requireAuth, requireRole } = require('../../../shared/middleware/auth');
const validateObjectId = require('../../../shared/middleware/objectId');

const router = express.Router();

router.use(requireAuth, requireRole('admin'));

router.post('/upload', upload.single('pdf'), uploadPDF);
router.get('/documents', getPDFDocuments);
router.delete('/documents/:id', validateObjectId(), deletePDFDocument);

module.exports = router;
