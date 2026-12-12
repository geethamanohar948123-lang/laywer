const express = require('express');
const { authenticate } = require('../middleware/authMiddleware');
const { requireRole, authorizeCaseAccess } = require('../middleware/rbacMiddleware');
const {
  getDashboard,
  respondToRequest,
  getCaseWorkspace,
  runRagAnalysis,
  verifyAiAnalysis,
  addRecordedSection,
  deleteRecordedSection,
  addPrivateNote,
  deletePrivateNote,
  addCourtReport,
  respondToNoc,
  getAdvocateHistory,
  updateConsultationStatus,
  getMyProfile,
  updateMyProfile,
  closeCase,
} = require('../controllers/lawyerController');

const router = express.Router();

router.use(authenticate, requireRole('Lawyer'));

router.get('/dashboard', getDashboard);
router.get('/profile', getMyProfile);
router.put('/profile', updateMyProfile);
router.get('/history', getAdvocateHistory);
router.post('/cases/:caseId/respond', authorizeCaseAccess, respondToRequest);
router.get('/cases/:caseId', authorizeCaseAccess, getCaseWorkspace);
router.post('/cases/:caseId/rag-analyze', authorizeCaseAccess, runRagAnalysis);
router.patch('/cases/:caseId/rag-analyze/:analysisId', authorizeCaseAccess, verifyAiAnalysis);
router.post('/cases/:caseId/sections', authorizeCaseAccess, addRecordedSection);
router.delete('/cases/:caseId/sections/:sectionId', authorizeCaseAccess, deleteRecordedSection);
router.post('/cases/:caseId/notes', authorizeCaseAccess, addPrivateNote);
router.delete('/cases/:caseId/notes/:noteId', authorizeCaseAccess, deletePrivateNote);
router.post('/cases/:caseId/court-reports', authorizeCaseAccess, addCourtReport);
router.post('/cases/:caseId/close', authorizeCaseAccess, closeCase);
router.post('/transfers/:transferId/respond', respondToNoc);
router.patch('/consultations/:consultationId', updateConsultationStatus);

module.exports = router;
