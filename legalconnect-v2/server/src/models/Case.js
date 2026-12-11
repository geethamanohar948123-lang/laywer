const mongoose = require('mongoose');

const caseSchema = new mongoose.Schema(
  {
    systemCaseId: { type: String, required: true, unique: true, index: true },
    title: { type: String, required: true, trim: true },
    category: { type: String, required: true },
    city: { type: String, required: true, default: 'Bengaluru' },
    clientId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    activeLawyerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    assignedIoId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    firNumber: { type: String, default: '', index: true },
    cnrNumber: { type: String, default: '', index: true },
    policeStation: { type: String, default: '' },
    incidentDate: { type: Date, required: true },
    applicableRegime: {
      type: String,
      enum: ['NEW_CRIMINAL_LAWS_2023', 'LEGACY_IPC_CRPC_IEA'],
      required: true,
    },
    // Immutable raw intake narrative (never overwritten by AI)
    rawNarrative: { type: String, required: true, immutable: true },
    rawNarrativeLanguage: { type: String, default: 'en' },
    // AI-organized structured facts stored separately after client confirmation
    structuredFacts: {
      summary: { type: String, default: '' },
      timeline: [{ type: String }],
      partiesInvolved: [{ type: String }],
      keyLocations: [{ type: String }],
      confirmedByClient: { type: Boolean, default: false },
      confirmedAt: { type: Date, default: null },
    },
    status: {
      type: String,
      enum: [
        'DRAFT',
        'PENDING_LAWYER_ACCEPTANCE',
        'ACTIVE',
        'TRANSFER_PENDING',
        'EXPIRED',
        'DECLINED',
        'CLOSED',
      ],
      default: 'PENDING_LAWYER_ACCEPTANCE',
    },
    slaDeadline: { type: Date, default: null },
    slaBreached: { type: Boolean, default: false },
    nextHearingDate: { type: Date, default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Case', caseSchema);
