const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const HttpError = require('../../../shared/utils/httpError');

// Relative UPLOAD_DIR values are resolved from the backend folder, not from wherever the process was started.
const BACKEND_ROOT = path.resolve(__dirname, '../../../..');
const uploadDir = path.resolve(BACKEND_ROOT, process.env.UPLOAD_DIR || 'uploads/pdfs');
fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => cb(null, `${Date.now()}-${crypto.randomUUID()}.pdf`)
});

// Browsers/Windows sometimes label PDFs differently, so the real check is the "%PDF-" signature in the controller.
const ALLOWED_MIME = ['application/pdf', 'application/x-pdf', 'application/octet-stream'];

const upload = multer({
  storage,
  limits: {
    fileSize: Number(process.env.MAX_PDF_SIZE_MB || 20) * 1024 * 1024,
    files: 1
  },
  fileFilter: (req, file, cb) => {
    const extension = path.extname(file.originalname).toLowerCase();
    if (extension !== '.pdf' || !ALLOWED_MIME.includes(file.mimetype)) {
      return cb(new HttpError(400, 'Only PDF files are allowed.'));
    }
    cb(null, true);
  }
});

module.exports = upload;
