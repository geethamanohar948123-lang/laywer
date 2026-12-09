const mongoose = require('mongoose');

// Strictly isolated private advocate notes: scoped to ownerLawyerId.
// NEVER visible to clients, Police_IO, or incoming lawyers after NOC transfer.
const lawyerNoteSchema = new mongoose.Schema(
  {
    caseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Case', required: true, index: true },
    ownerLawyerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true },
    content: { type: String, required: true },
    tags: [{ type: String }],
  },
  { timestamps: true }
);

module.exports = mongoose.model('LawyerNote', lawyerNoteSchema);
