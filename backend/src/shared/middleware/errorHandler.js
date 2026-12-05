const multer = require('multer');

// 404 for any /api route nobody handled.
function notFound(req, res) {
  res.status(404).json({ message: 'Endpoint not found.' });
}

// Central error handler. Must be registered AFTER every route.
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  // Upload errors (file too large, wrong type, etc.)
  if (err instanceof multer.MulterError) {
    const status = err.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
    const message = err.code === 'LIMIT_FILE_SIZE'
      ? `PDF is too large. Maximum size is ${Number(process.env.MAX_PDF_SIZE_MB || 20)} MB.`
      : err.message;
    return res.status(status).json({ message });
  }

  // Malformed JSON body
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Request body is not valid JSON.' });
  }
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ message: 'Request body is too large.' });
  }

  // Mongoose problems that are the caller's fault
  if (err.name === 'ValidationError') {
    return res.status(400).json({ message: Object.values(err.errors).map(e => e.message).join(' ') });
  }
  if (err.name === 'CastError') {
    return res.status(400).json({ message: 'Invalid identifier or value.' });
  }

  const status = err.status || (err.code === 11000 ? 409 : 500);
  if (status >= 500) console.error(err);

  const message = status >= 500
    ? 'An unexpected server error occurred.'
    : err.code === 11000 ? 'That record already exists.' : err.message;

  const body = { message };
  if (err.code && typeof err.code === 'string') body.code = err.code;
  res.status(status).json(body);
}

module.exports = { notFound, errorHandler };
