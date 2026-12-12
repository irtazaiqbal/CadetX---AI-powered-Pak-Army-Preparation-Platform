const EligibilityAssessment = require('../../modules/eligibility/models/EligibilityAssessment');

// Blocks candidates whose latest Eligibility Check is missing or "Not Eligible".
// Use it AFTER requireAuth. Admins and reviewers are not affected.
async function requireEligible(req, res, next) {
  try {
    if (req.user && req.user.role !== 'candidate') return next();

    const latest = await EligibilityAssessment.findOne({ user: req.user._id })
      .sort({ createdAt: -1 })
      .select('computed.overallStatus')
      .lean();

    if (!latest) {
      return res.status(403).json({
        message: 'Complete the Eligibility Check first to unlock this module.',
        code: 'ELIGIBILITY_REQUIRED'
      });
    }

    if (latest.computed?.overallStatus !== 'Eligible') {
      return res.status(403).json({
        message: 'This module is locked because your latest Eligibility Check result is Not Eligible.',
        code: 'NOT_ELIGIBLE'
      });
    }

    next();
  } catch (error) {
    next(error);
  }
}

module.exports = requireEligible;
