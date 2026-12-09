const Case = require('../models/Case');
const PoliceRecord = require('../models/PoliceRecord');
const { saveEncryptedObject } = require('../config/storage');
const { sha256Buffer } = require('../services/hashService');
const { extractOcrText } = require('../services/ocrService');
const { appendAuditEvent } = require('../services/auditService');

async function lookupCase(req, res) {
  try {
    const { query } = req.query;
    if (!query || !query.trim()) {
      const recent = await Case.find()
        .select('systemCaseId title category city firNumber cnrNumber incidentDate status')
        .sort({ createdAt: -1 })
        .limit(15)
        .lean();
      return res.json({ cases: recent });
    }

    const q = query.trim();
    const regex = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    const cases = await Case.find({
      $or: [{ systemCaseId: regex }, { firNumber: regex }, { cnrNumber: regex }, { title: regex }],
    })
      .select('systemCaseId title category city firNumber cnrNumber incidentDate status policeStation')
      .sort({ createdAt: -1 })
      .limit(20)
      .lean();

    res.json({ cases });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function getCaseRecordsForIo(req, res) {
  try {
    const records = await PoliceRecord.find({ caseId: req.caseDoc._id })
      .sort({ createdAt: -1 })
      .lean();
    res.json({ case: req.caseDoc, records });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function publishEvidence(req, res) {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Evidence file is required' });
    }
    const {
      recordType = 'FIR',
      title = 'IO Verified Record',
      disclosureClass = 'CLIENT_AND_LAWYER',
      firNumber = '',
      cnrNumber = '',
      notes = '',
    } = req.body;

    const latestVersion = await PoliceRecord.findOne({
      caseId: req.caseDoc._id,
      recordType,
      recordSource: 'IO_VERIFIED',
    })
      .sort({ version: -1 })
      .lean();

    const version = latestVersion ? latestVersion.version + 1 : 1;
    const sha256Hash = sha256Buffer(req.file.buffer);
    const storageKey = saveEncryptedObject(
      `IO_${req.caseDoc.systemCaseId}_v${version}_${Date.now()}_${req.file.originalname}`,
      req.file.buffer
    );
    const ocrText = extractOcrText(req.file.buffer, req.file.mimetype, req.file.originalname);

    const record = await PoliceRecord.create({
      caseId: req.caseDoc._id,
      uploadedByUserId: req.user._id,
      uploadedByRole: 'Police_IO',
      recordType,
      title,
      recordSource: 'IO_VERIFIED',
      disclosureClass,
      version,
      originalFilename: req.file.originalname,
      mimeType: req.file.mimetype,
      fileSize: req.file.size,
      storageKey,
      sha256Hash,
      ocrText,
      ocrVerified: false,
      firNumber: firNumber || req.caseDoc.firNumber,
      notes,
    });

    if (firNumber) req.caseDoc.firNumber = firNumber;
    if (cnrNumber) req.caseDoc.cnrNumber = cnrNumber;
    req.caseDoc.assignedIoId = req.user._id;
    await req.caseDoc.save();

    await appendAuditEvent({
      caseId: req.caseDoc._id,
      actorUserId: req.user._id,
      actorRole: req.user.role,
      action: 'IO_PUBLISHED_VERIFIED_RECORD',
      resourceType: 'PoliceRecord',
      resourceId: record._id,
      details: { recordType, disclosureClass, version, sha256Hash },
    });

    res.status(201).json({ record });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function verifyOcrText(req, res) {
  try {
    const { recordId } = req.params;
    const { ocrText } = req.body;
    const record = await PoliceRecord.findById(recordId);
    if (!record) {
      return res.status(404).json({ error: 'Record not found' });
    }

    record.ocrText = ocrText ?? record.ocrText;
    record.ocrVerified = true;
    await record.save();

    await appendAuditEvent({
      caseId: record.caseId,
      actorUserId: req.user._id,
      actorRole: req.user.role,
      action: 'IO_VERIFIED_OCR_TEXT',
      resourceType: 'PoliceRecord',
      resourceId: record._id,
      details: { sha256Hash: record.sha256Hash },
    });

    res.json({ record });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

module.exports = {
  lookupCase,
  getCaseRecordsForIo,
  publishEvidence,
  verifyOcrText,
};
