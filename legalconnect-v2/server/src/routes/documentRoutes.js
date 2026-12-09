const express = require('express');
const { authenticate } = require('../middleware/authMiddleware');
const { documentDownloadLimiter } = require('../middleware/rateLimiter');
const {
  getSignedViewUrl,
  streamSignedDocument,
  verifyRecordIntegrity,
} = require('../controllers/documentController');

const router = express.Router();

// Publicly-reachable ONLY with a valid 5-minute HMAC signed token (never raw /uploads)
router.get('/stream/:token', documentDownloadLimiter, streamSignedDocument);

router.get('/:recordId/signed-url', authenticate, documentDownloadLimiter, getSignedViewUrl);
router.get('/:recordId/verify-integrity', authenticate, verifyRecordIntegrity);

module.exports = router;
