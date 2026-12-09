const mongoose = require('mongoose');

const courtReportSchema = new mongoose.Schema(
  {
    caseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Case', required: true, index: true },
    lawyerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    courtName: { type: String, required: true },
    hearingDate: { type: Date, required: true },
    nextHearingDate: { type: Date, default: null },
    orderSummary: { type: String, required: true },
    stage: { type: String, default: 'Hearing' },
    visibleToClient: { type: Boolean, default: true },
    attachmentStorageKey: { type: String, default: '' },
    attachmentHash: { type: String, default: '' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('CourtReport', courtReportSchema);
