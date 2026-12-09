const mongoose = require('mongoose');

const aiAnalysisSchema = new mongoose.Schema(
  {
    caseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Case', required: true, index: true },
    applicableRegime: { type: String, required: true },
    transitionRuleApplied: { type: String, required: true },
    summaryFacts: [{ type: String }],
    suggestions: [
      {
        act: String,
        shortCode: String,
        section: String,
        title: String,
        relevanceScore: Number,
        explanation: String,
        matchedFacts: [String],
        cognizable: Boolean,
        bailable: Boolean,
      },
    ],
    disclaimer: { type: String, required: true },
    modelUsed: { type: String, default: 'gemini-2.5-flash' },
    verificationStatus: {
      type: String,
      enum: ['PENDING_LAWYER_REVIEW', 'REVIEWED', 'DISMISSED'],
      default: 'PENDING_LAWYER_REVIEW',
    },
    reviewedByLawyerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    reviewedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model('AIAnalysis', aiAnalysisSchema);
