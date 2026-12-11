const mongoose = require('mongoose');

const caseAssignmentSchema = new mongoose.Schema(
  {
    caseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Case', required: true, index: true },
    lawyerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    assignedByClientId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    status: {
      type: String,
      enum: ['PENDING', 'ACCEPTED', 'DECLINED', 'EXPIRED', 'TRANSFERRED_OUT', 'COMPLETED'],
      default: 'PENDING',
    },
    conflictCheckConfirmed: { type: Boolean, default: false },
    nocCleared: { type: Boolean, default: false },
    acceptedAt: { type: Date, default: null },
    endedAt: { type: Date, default: null },
    endReason: { type: String, default: '' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('CaseAssignment', caseAssignmentSchema);
