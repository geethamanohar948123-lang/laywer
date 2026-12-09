const mongoose = require('mongoose');

// Append-only hash-chained event ledger
const auditLogSchema = new mongoose.Schema(
  {
    caseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Case', default: null, index: true },
    actorUserId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    actorRole: { type: String, required: true },
    action: { type: String, required: true },
    resourceType: { type: String, default: 'Case' },
    resourceId: { type: String, default: '' },
    details: { type: mongoose.Schema.Types.Mixed, default: {} },
    prevHash: { type: String, required: true },
    entryHash: { type: String, required: true, unique: true },
    timestamp: { type: Date, default: Date.now, immutable: true },
  },
  { versionKey: false }
);

module.exports = mongoose.model('AuditLog', auditLogSchema);
