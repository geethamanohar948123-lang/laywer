const mongoose = require('mongoose');

const complaintSchema = new mongoose.Schema(
  {
    caseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Case', default: null },
    raisedByUserId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    category: {
      type: String,
      enum: ['SLA_DELAY', 'NOC_DISPUTE', 'EVIDENCE_INTEGRITY', 'TECHNICAL', 'OTHER'],
      required: true,
    },
    description: { type: String, required: true },
    status: {
      type: String,
      enum: ['OPEN', 'UNDER_REVIEW', 'RESOLVED'],
      default: 'OPEN',
    },
    resolutionNotes: { type: String, default: '' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Complaint', complaintSchema);
