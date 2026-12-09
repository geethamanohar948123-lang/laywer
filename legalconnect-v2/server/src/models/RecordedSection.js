const mongoose = require('mongoose');

const recordedSectionSchema = new mongoose.Schema(
  {
    caseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Case', required: true, index: true },
    lawyerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    act: { type: String, required: true },
    shortCode: { type: String, required: true },
    section: { type: String, required: true },
    title: { type: String, required: true },
    source: { type: String, enum: ['AI_PINNED', 'MANUAL'], default: 'AI_PINNED' },
    advocateNotes: { type: String, default: '' },
    precedents: [{ type: String }],
  },
  { timestamps: true }
);

module.exports = mongoose.model('RecordedSection', recordedSectionSchema);
