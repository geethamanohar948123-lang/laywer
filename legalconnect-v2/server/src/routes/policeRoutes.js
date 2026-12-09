const express = require('express');
const multer = require('multer');
const { authenticate } = require('../middleware/authMiddleware');
const { requireRole, authorizeCaseAccess } = require('../middleware/rbacMiddleware');
const {
  lookupCase,
  getCaseRecordsForIo,
  publishEvidence,
  verifyOcrText,
} = require('../controllers/policeController');

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 20 * 1024 * 1024 } });

router.use(authenticate, requireRole('Police_IO'));

router.get('/cases/lookup', lookupCase);
router.get('/cases/:caseId/records', authorizeCaseAccess, getCaseRecordsForIo);
router.post('/cases/:caseId/records', authorizeCaseAccess, upload.single('file'), publishEvidence);
router.patch('/records/:recordId/verify-ocr', verifyOcrText);

module.exports = router;
