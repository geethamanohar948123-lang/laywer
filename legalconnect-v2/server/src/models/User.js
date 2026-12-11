const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    role: {
      type: String,
      enum: ['Client', 'Lawyer', 'Police_IO', 'Admin'],
      required: true,
    },
    phone: { type: String, default: '' },
    city: { type: String, default: 'Bengaluru' },
    preferredLanguage: {
      type: String,
      enum: ['en', 'kn', 'hi', 'te'],
      default: 'en',
    },
    stationName: { type: String, default: '' }, // For Police_IO
    badgeNumber: { type: String, default: '' }, // For Police_IO
    sessionVersion: { type: Number, default: 1 },
    refreshTokens: [{ type: String }],
    resetOtpHash: { type: String, default: null },
    resetOtpExpires: { type: Date, default: null },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('User', userSchema);
