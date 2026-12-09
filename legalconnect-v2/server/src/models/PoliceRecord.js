const mongoose = require('mongoose');

const policeRecordSchema = new mongoose.Schema(
  {
    caseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Case', required: true, index: true },
    uploadedByUserId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    uploadedByRole: { type: String, enum: ['Client', 'Lawyer', 'Police_IO'], required: true },
    recordType: {
      type: String,
      enum: ['FIR', 'CHARGE_SHEET', 'FORENSIC_REPORT', 'SEIZURE_MEMO', 'CASE_DIARY', 'COURT_FILING', 'OTHER'],
      required: true,
    },
    title: { type: String, required: true },
    // Standalone resilience: UNVERIFIED_COPY until Police IO publishes IO_VERIFIED
    recordSource: {
      type: String,
      enum: ['IO_VERIFIED', 'UNVERIFIED_COPY'],
      default: 'UNVERIFIED_COPY',
    },
    // Disclosure gate controlled by Police IO (or default CLIENT_AND_LAWYER for client uploads)
    disclosureClass: {
      type: String,
      enum: ['CLIENT_AND_LAWYER', 'LAWYER_ONLY_REDACTED', 'SEALED_COURT_ONLY'],
      default: 'CLIENT_AND_LAWYER',
    },
    version: { type: Number, default: 1 },
    originalFilename: { type: String, required: true },
    mimeType: { type: String, required: true },
    fileSize: { type: Number, required: true },
    storageKey: { type: String, required: true },
    sha256Hash: { type: String, required: true },
    ocrText: { type: String, default: '' },
    ocrVerified: { type: Boolean, default: false },
    firNumber: { type: String, default: '' },
    notes: { type: String, default: '' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('PoliceRecord', policeRecordSchema);
