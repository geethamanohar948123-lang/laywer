const Case = require('../models/Case');
const CaseAssignment = require('../models/CaseAssignment');

function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ error: `Forbidden: requires role ${allowedRoles.join(' or ')}` });
    }
    next();
  };
}

/**
 * Case-level IDOR protection:
 * - Client: must own case.clientId
 * - Lawyer: must be case.activeLawyerId OR have an active/pending/historical CaseAssignment (read-only for transferred-out)
 * - Police_IO: allowed for case lookup & evidence publishing
 * - Admin: allowed
 */
async function authorizeCaseAccess(req, res, next) {
  try {
    const caseId = req.params.caseId || req.params.id;
    const foundCase = await Case.findById(caseId);
    if (!foundCase) {
      return res.status(404).json({ error: 'Case not found' });
    }

    const user = req.user;
    if (user.role === 'Admin' || user.role === 'Police_IO') {
      req.caseDoc = foundCase;
      return next();
    }

    if (user.role === 'Client') {
      if (String(foundCase.clientId) !== String(user._id)) {
        return res.status(403).json({ error: 'IDOR Protection: You do not own this case' });
      }
      req.caseDoc = foundCase;
      return next();
    }

    if (user.role === 'Lawyer') {
      const isActive = foundCase.activeLawyerId && String(foundCase.activeLawyerId) === String(user._id);
      if (isActive) {
        req.caseDoc = foundCase;
        req.isActiveLawyer = true;
        return next();
      }
      const assignment = await CaseAssignment.findOne({ caseId: foundCase._id, lawyerId: user._id });
      if (assignment) {
        req.caseDoc = foundCase;
        req.isActiveLawyer = false;
        req.lawyerAssignmentStatus = assignment.status;
        return next();
      }
      // Allow advocate to claim/accept an open unassigned DRAFT case via /respond
      if (foundCase.status === 'DRAFT' && !foundCase.activeLawyerId && req.path.endsWith('/respond')) {
        req.caseDoc = foundCase;
        req.isActiveLawyer = false;
        return next();
      }
      return res.status(403).json({ error: 'IDOR Protection: Case is not assigned to you' });
    }

    return res.status(403).json({ error: 'Forbidden' });
  } catch (err) {
    return res.status(400).json({ error: 'Invalid case identifier' });
  }
}

module.exports = { requireRole, authorizeCaseAccess };
