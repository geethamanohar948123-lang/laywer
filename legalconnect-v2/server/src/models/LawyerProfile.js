const mongoose = require('mongoose');

// BCI Rule 36 Compliant: Strictly neutral, unranked directory fields only.
// No star ratings, paid boosts, or promotional badges.
const lawyerProfileSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    barEnrolmentNumber: { type: String, required: true, unique: true },
    barEnrolmentYear: { type: Number, required: true },
    stateBarCouncil: { type: String, required: true, default: 'Karnataka State Bar Council' },
    practiceCategories: [{ type: String, required: true }],
    specialization: { type: String, default: '', trim: true },
    profilePic: { type: String, default: '' },
    city: { type: String, required: true },
    courtsPracticing: [{ type: String }],
    languages: [{ type: String, required: true }],
    availabilityStatus: {
      type: String,
      enum: ['AVAILABLE', 'LIMITED', 'UNAVAILABLE'],
      default: 'AVAILABLE',
    },
    isVerifiedAdvocate: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('LawyerProfile', lawyerProfileSchema);
