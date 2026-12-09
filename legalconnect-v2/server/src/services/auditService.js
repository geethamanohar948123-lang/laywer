const AuditLog = require('../models/AuditLog');
const { computeAuditEntryHash } = require('./hashService');

const GENESIS_HASH = '0'.repeat(64);

async function appendAuditEvent({
  caseId = null,
  actorUserId = null,
  actorRole,
  action,
  resourceType = 'Case',
  resourceId = '',
  details = {},
}) {
  const lastEntry = await AuditLog.findOne().sort({ timestamp: -1, _id: -1 }).lean();
  const prevHash = lastEntry ? lastEntry.entryHash : GENESIS_HASH;
  const timestamp = new Date();
  const entryHash = computeAuditEntryHash({
    prevHash,
    caseId,
    actorUserId,
    actorRole,
    action,
    resourceType,
    resourceId,
    details,
    timestamp,
  });

  return AuditLog.create({
    caseId,
    actorUserId,
    actorRole,
    action,
    resourceType,
    resourceId: String(resourceId || ''),
    details,
    prevHash,
    entryHash,
    timestamp,
  });
}

async function verifyAuditChain(caseId = null) {
  const query = caseId ? { caseId } : {};
  const entries = await AuditLog.find(query).sort({ timestamp: 1, _id: 1 }).lean();
  if (!caseId) {
    let expectedPrev = GENESIS_HASH;
    for (const entry of entries) {
      if (entry.prevHash !== expectedPrev) {
        return { valid: false, brokenAtId: entry._id, count: entries.length };
      }
      const recomputed = computeAuditEntryHash(entry);
      if (recomputed !== entry.entryHash) {
        return { valid: false, brokenAtId: entry._id, count: entries.length };
      }
      expectedPrev = entry.entryHash;
    }
  } else {
    for (const entry of entries) {
      const recomputed = computeAuditEntryHash(entry);
      if (recomputed !== entry.entryHash) {
        return { valid: false, brokenAtId: entry._id, count: entries.length };
      }
    }
  }
  return { valid: true, count: entries.length };
}

module.exports = {
  appendAuditEvent,
  verifyAuditChain,
};
