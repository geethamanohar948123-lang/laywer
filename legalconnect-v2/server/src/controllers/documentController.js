const PoliceRecord = require('../models/PoliceRecord');
const Case = require('../models/Case');
const CaseAssignment = require('../models/CaseAssignment');
const { readDecryptedObject } = require('../config/storage');
const { sha256Buffer } = require('../services/hashService');
const { generateSignedDocToken, verifySignedDocToken } = require('../services/signedUrlService');
const { appendAuditEvent } = require('../services/auditService');

async function authorizeRecordAccess(user, record) {
  if (user.role === 'Admin' || user.role === 'Police_IO') return true;

  const caseDoc = await Case.findById(record.caseId);
  if (!caseDoc) return false;

  if (user.role === 'Client') {
    if (String(caseDoc.clientId) !== String(user._id)) return false;
    return record.disclosureClass === 'CLIENT_AND_LAWYER';
  }

  if (user.role === 'Lawyer') {
    const isActive = caseDoc.activeLawyerId && String(caseDoc.activeLawyerId) === String(user._id);
    const hasAssignment = isActive || Boolean(await CaseAssignment.findOne({ caseId: caseDoc._id, lawyerId: user._id }));
    if (!hasAssignment) return false;
    return record.disclosureClass !== 'SEALED_COURT_ONLY';
  }

  return false;
}

async function getSignedViewUrl(req, res) {
  try {
    const record = await PoliceRecord.findById(req.params.recordId);
    if (!record) {
      return res.status(404).json({ error: 'Record not found' });
    }
    const allowed = await authorizeRecordAccess(req.user, record);
    if (!allowed) {
      return res.status(403).json({ error: 'Forbidden: Disclosure gate or IDOR check blocked access' });
    }

    const { token, expiresAt } = generateSignedDocToken({
      recordId: record._id,
      userId: req.user._id,
      role: req.user.role,
    });

    res.json({
      signedUrl: `/api/documents/stream/${encodeURIComponent(token)}`,
      expiresAt,
      sha256Hash: record.sha256Hash,
      filename: record.originalFilename,
      mimeType: record.mimeType,
      recordSource: record.recordSource,
      disclosureClass: record.disclosureClass,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function streamSignedDocument(req, res) {
  try {
    const decoded = verifySignedDocToken(req.params.token);
    const record = await PoliceRecord.findById(decoded.recordId);
    if (!record) {
      return res.status(404).json({ error: 'Document not found' });
    }

    const buffer = readDecryptedObject(record.storageKey);
    const currentHash = sha256Buffer(buffer);
    const integrityStatus = currentHash === record.sha256Hash ? 'VERIFIED' : 'TAMPERED';

    await appendAuditEvent({
      caseId: record.caseId,
      actorUserId: decoded.userId,
      actorRole: decoded.role,
      action: 'SIGNED_DOCUMENT_ACCESSED',
      resourceType: 'PoliceRecord',
      resourceId: record._id,
      details: { integrityStatus, sha256Hash: currentHash },
    });

    res.setHeader('Content-Type', record.mimeType || 'application/octet-stream');
    res.setHeader('Content-Disposition', `inline; filename="${record.originalFilename}"`);
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    res.setHeader('X-Integrity-Status', integrityStatus);
    res.setHeader('X-Sha256-Hash', currentHash);
    res.send(buffer);
  } catch (err) {
    res.status(401).json({ error: err.message });
  }
}

async function verifyRecordIntegrity(req, res) {
  try {
    const record = await PoliceRecord.findById(req.params.recordId);
    if (!record) {
      return res.status(404).json({ error: 'Record not found' });
    }
    const allowed = await authorizeRecordAccess(req.user, record);
    if (!allowed) {
      return res.status(403).json({ error: 'Forbidden' });
    }
    const buffer = readDecryptedObject(record.storageKey);
    const actualHash = sha256Buffer(buffer);
    const status = actualHash === record.sha256Hash ? 'VERIFIED' : 'TAMPERED';
    res.json({
      recordId: record._id,
      expectedHash: record.sha256Hash,
      actualHash,
      status,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

module.exports = {
  getSignedViewUrl,
  streamSignedDocument,
  verifyRecordIntegrity,
};
