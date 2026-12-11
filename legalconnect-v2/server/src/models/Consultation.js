const mongoose = require('mongoose');

const consultationSchema = new mongoose.Schema(
  {
    clientId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    lawyerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    caseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Case', default: null },
    scheduledDate: { type: Date, required: true },
    timeSlot: { type: String, required: true },
    mode: { type: String, enum: ['VIDEO', 'AUDIO', 'CHAT'], default: 'VIDEO' },
    topic: { type: String, required: true, trim: true },
    meetingLink: { type: String, default: '' },
    status: {
      type: String,
      enum: ['REQUESTED', 'CONFIRMED', 'COMPLETED', 'CANCELLED'],
      default: 'REQUESTED',
    },
    lawyerNotes: { type: String, default: '' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Consultation', consultationSchema);
