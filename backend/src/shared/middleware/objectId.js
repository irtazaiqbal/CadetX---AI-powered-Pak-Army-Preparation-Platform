const mongoose = require('mongoose');

// Rejects requests whose :param is not a valid MongoDB ObjectId (instead of a 500 CastError).
function validateObjectId(param = 'id') {
  return (req, res, next) => {
    if (!mongoose.isValidObjectId(req.params[param])) {
      return res.status(400).json({ message: 'Invalid ID.' });
    }
    next();
  };
}

module.exports = validateObjectId;
