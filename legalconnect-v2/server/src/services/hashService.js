const crypto = require('crypto');

function sha256Buffer(buffer) {
  return crypto.createHash('sha256').update(buffer).digest('hex');
}

function sha256String(input) {
  return crypto.createHash('sha256').update(String(input)).digest('hex');
}

function computeAuditEntryHash({ prevHash, caseId, actorUserId, actorRole, action, resourceType, resourceId, details, timestamp }) {
  const canonical = JSON.stringify({
    prevHash,
    caseId: caseId ? String(caseId) : null,
    actorUserId: actorUserId ? String(actorUserId) : null,
    actorRole,
    action,
    resourceType,
    resourceId: String(resourceId || ''),
    details: details || {},
    timestamp: new Date(timestamp).toISOString(),
  });
  return sha256String(canonical);
}

module.exports = {
  sha256Buffer,
  sha256String,
  computeAuditEntryHash,
};
