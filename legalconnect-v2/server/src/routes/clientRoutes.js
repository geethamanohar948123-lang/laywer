const express = require('express');
const multer = require('multer');
const { authenticate } = require('../middleware/authMiddleware');
const { requireRole, authorizeCaseAccess } = require('../middleware/rbacMiddleware');
const {
  discoverLawyers,
  previewStructuredFacts,
  createCase,
  assignLawyerToCase,
  getClientCases,
  getClientCaseDetail,
  uploadUnverifiedCopy,
  initiateNocTransfer,
  submitCourtOrderOverride,
  fileComplaint,
  getComplaints,
  bookConsultation,
  getClientConsultations,
  supportChat,
} = require('../controllers/clientController');

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 15 * 1024 * 1024 } });

router.use(authenticate);

// Neutral directory accessible to Client (and Lawyer for incoming transfer selection)
router.get('/lawyers', requireRole('Client', 'Lawyer'), discoverLawyers);

router.use(requireRole('Client'));
router.post('/cases/preview-facts', previewStructuredFacts);
router.post('/cases', createCase);
router.post('/cases/:caseId/assign-lawyer', authorizeCaseAccess, assignLawyerToCase);
router.get('/cases', getClientCases);
router.get('/cases/:caseId', authorizeCaseAccess, getClientCaseDetail);
router.post('/cases/:caseId/records', authorizeCaseAccess, upload.single('file'), uploadUnverifiedCopy);
router.post('/cases/:caseId/transfer', authorizeCaseAccess, initiateNocTransfer);
router.post(
  '/cases/:caseId/transfer/:transferId/court-override',
  authorizeCaseAccess,
  upload.single('file'),
  submitCourtOrderOverride
);
router.get('/complaints', getComplaints);
router.post('/complaints', fileComplaint);
router.get('/consultations', getClientConsultations);
router.post('/consultations', bookConsultation);
router.post('/support-chat', supportChat);

module.exports = router;
