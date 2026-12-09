const mongoose = require('mongoose');

const transferSchema = new mongoose.Schema(
  {
    caseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Case', required: true, index: true },
    clientId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    outgoingLawyerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    incomingLawyerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    reason: { type: String, required: true },
    status: {
      type: String,
      enum: [
        'NOC_REQUESTED',
        'NOC_GRANTED',
        'NOC_DISPUTED',
        'COURT_ORDER_OVERRIDE_SUBMITTED',
        'COMPLETED',
        'CANCELLED',
      ],
      default: 'NOC_REQUESTED',
    },
    outgoingLawyerRemarks: { type: String, default: '' },
    // Court-Order / Vakalatnama Substitution Override when outgoing lawyer refuses/disputes NOC
    courtOrderOverride: {
      submitted: { type: Boolean, default: false },
      orderReferenceNumber: { type: String, default: '' },
      courtName: { type: String, default: '' },
      storageKey: { type: String, default: '' },
      sha256Hash: { type: String, default: '' },
      submittedAt: { type: Date, default: null },
    },
    completedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Transfer', transferSchema);
