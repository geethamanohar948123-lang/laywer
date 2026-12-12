const crypto = require('crypto');
const Case = require('../models/Case');
const CaseAssignment = require('../models/CaseAssignment');
const LawyerProfile = require('../models/LawyerProfile');
const PoliceRecord = require('../models/PoliceRecord');
const CourtReport = require('../models/CourtReport');
const Transfer = require('../models/Transfer');
const AuditLog = require('../models/AuditLog');
const Complaint = require('../models/Complaint');
const Consultation = require('../models/Consultation');
const { saveEncryptedObject } = require('../config/storage');
const { sha256Buffer } = require('../services/hashService');
const { extractOcrText } = require('../services/ocrService');
const { appendAuditEvent } = require('../services/auditService');
const {
  determineApplicableRegime,
  extractStructuredFacts,
} = require('../services/ragClientService');
const { checkSlaBreaches } = require('../services/slaScheduler');
const { triggerBackgroundSync } = require('../services/supabaseSyncService');

// BCI Rule 36 Compliant Neutral Lawyer Directory
async function discoverLawyers(req, res) {
  try {
    const { category, city, language, minEnrolmentYear } = req.query;
    const filter = { isVerifiedAdvocate: true };
    if (category) filter.practiceCategories = category;
    if (city) filter.city = new RegExp(`^${city.trim()}$`, 'i');
    if (language) filter.languages = language;
    if (minEnrolmentYear) filter.barEnrolmentYear = { $gte: Number(minEnrolmentYear) };

    // Strictly unranked: deterministic alphabetical/enrolment order, no ratings or paid boosts
    const profiles = await LawyerProfile.find(filter)
      .populate('userId', 'name email city preferredLanguage')
      .sort({ barEnrolmentYear: 1 })
      .lean();

    const neutralDirectory = profiles
      .filter((p) => p.userId)
      .map((p) => ({
        lawyerId: p.userId._id,
        name: p.userId.name,
        barEnrolmentNumber: p.barEnrolmentNumber,
        barEnrolmentYear: p.barEnrolmentYear,
        stateBarCouncil: p.stateBarCouncil,
        practiceCategories: p.practiceCategories,
        specialization: p.specialization || '',
        profilePic: p.profilePic || '',
        city: p.city,
        courtsPracticing: p.courtsPracticing,
        languages: p.languages,
        availabilityStatus: p.availabilityStatus,
      }));

    res.json({
      bciRule36Notice:
        'Neutral, unranked advocate directory. Filtered strictly by practice area, city, language, and Bar enrolment year.',
      lawyers: neutralDirectory,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function previewStructuredFacts(req, res) {
  try {
    const { rawNarrative, incidentDate, city, category } = req.body;
    if (!rawNarrative || !incidentDate) {
      return res.status(400).json({ error: 'rawNarrative and incidentDate are required' });
    }
    const applicableRegime = determineApplicableRegime(incidentDate);
    const structuredFacts = extractStructuredFacts({ rawNarrative, incidentDate, city, category });
    res.json({ applicableRegime, structuredFacts });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function createCase(req, res) {
  try {
    const {
      title,
      category,
      city,
      incidentDate,
      rawNarrative,
      rawNarrativeLanguage = 'en',
      structuredFacts,
      selectedLawyerId,
      firNumber = '',
      policeStation = '',
    } = req.body;

    if (!title || !category || !incidentDate || !rawNarrative) {
      return res.status(400).json({ error: 'title, category, incidentDate, and rawNarrative are required' });
    }

    const applicableRegime = determineApplicableRegime(incidentDate);
    const systemCaseId = `LC-${new Date().getFullYear()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const slaHours = Number(process.env.SLA_HOURS || 48);
    const slaDeadline = selectedLawyerId ? new Date(Date.now() + slaHours * 3600 * 1000) : null;

    const newCase = await Case.create({
      systemCaseId,
      title,
      category,
      city: city || req.user.city || 'Bengaluru',
      clientId: req.user._id,
      activeLawyerId: selectedLawyerId || null,
      firNumber,
      policeStation,
      incidentDate: new Date(incidentDate),
      applicableRegime,
      rawNarrative,
      rawNarrativeLanguage,
      structuredFacts: {
        summary: structuredFacts?.summary || '',
        timeline: structuredFacts?.timeline || [],
        partiesInvolved: structuredFacts?.partiesInvolved || [],
        keyLocations: structuredFacts?.keyLocations || [],
        confirmedByClient: Boolean(structuredFacts?.confirmedByClient),
        confirmedAt: structuredFacts?.confirmedByClient ? new Date() : null,
      },
      status: selectedLawyerId ? 'PENDING_LAWYER_ACCEPTANCE' : 'DRAFT',
      slaDeadline,
    });

    if (selectedLawyerId) {
      await CaseAssignment.create({
        caseId: newCase._id,
        lawyerId: selectedLawyerId,
        assignedByClientId: req.user._id,
        status: 'PENDING',
      });
    }

    await appendAuditEvent({
      caseId: newCase._id,
      actorUserId: req.user._id,
      actorRole: req.user.role,
      action: 'CASE_CREATED_IMMUTABLE_INTAKE',
      resourceType: 'Case',
      resourceId: newCase.systemCaseId,
      details: { applicableRegime, selectedLawyerId: selectedLawyerId || null },
    });
    triggerBackgroundSync();

    res.status(201).json({ case: newCase });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function assignLawyerToCase(req, res) {
  try {
    const { lawyerId } = req.body;
    const caseDoc = req.caseDoc;
    if (!lawyerId) {
      return res.status(400).json({ error: 'lawyerId is required' });
    }
    const slaHours = Number(process.env.SLA_HOURS || 48);
    caseDoc.activeLawyerId = lawyerId;
    caseDoc.status = 'PENDING_LAWYER_ACCEPTANCE';
    caseDoc.slaDeadline = new Date(Date.now() + slaHours * 3600 * 1000);
    await caseDoc.save();

    await CaseAssignment.findOneAndUpdate(
      { caseId: caseDoc._id, lawyerId, status: 'PENDING' },
      {
        caseId: caseDoc._id,
        lawyerId,
        assignedByClientId: req.user._id,
        status: 'PENDING',
      },
      { upsert: true, new: true }
    );

    await appendAuditEvent({
      caseId: caseDoc._id,
      actorUserId: req.user._id,
      actorRole: req.user.role,
      action: 'LAWYER_ASSIGNMENT_REQUESTED',
      resourceType: 'Case',
      resourceId: caseDoc.systemCaseId,
      details: { lawyerId },
    });
    triggerBackgroundSync();

    res.json({ case: caseDoc });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function getClientCases(req, res) {
  try {
    await checkSlaBreaches();
    const cases = await Case.find({ clientId: req.user._id })
      .populate('activeLawyerId', 'name email city')
      .sort({ createdAt: -1 })
      .lean();
    res.json({ cases });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function getClientCaseDetail(req, res) {
  try {
    const caseDoc = await Case.findById(req.caseDoc._id)
      .populate('activeLawyerId', 'name email city')
      .lean();

    let activeLawyerProfile = null;
    if (caseDoc.activeLawyerId?._id) {
      activeLawyerProfile = await LawyerProfile.findOne({ userId: caseDoc.activeLawyerId._id })
        .select('profilePic specialization barEnrolmentNumber barEnrolmentYear city')
        .lean();
    }

    // Disclosure gate: Clients only see CLIENT_AND_LAWYER records (never LAWYER_ONLY_REDACTED or SEALED_COURT_ONLY)
    const records = await PoliceRecord.find({
      caseId: caseDoc._id,
      disclosureClass: 'CLIENT_AND_LAWYER',
    })
      .sort({ createdAt: -1 })
      .lean();

    const courtReports = await CourtReport.find({
      caseId: caseDoc._id,
      visibleToClient: true,
    })
      .sort({ hearingDate: -1 })
      .lean();

    const transfers = await Transfer.find({ caseId: caseDoc._id })
      .populate('outgoingLawyerId', 'name')
      .populate('incomingLawyerId', 'name')
      .sort({ createdAt: -1 })
      .lean();

    const auditTrail = await AuditLog.find({ caseId: caseDoc._id })
      .sort({ timestamp: -1 })
      .limit(40)
      .lean();

    res.json({
      case: caseDoc,
      activeLawyerProfile,
      records,
      courtReports,
      transfers,
      auditTrail,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

// Standalone resilience: Client uploads certified copy tagged UNVERIFIED_COPY
async function uploadUnverifiedCopy(req, res) {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Document file is required' });
    }
    const { recordType = 'FIR', title = 'Client Certified Copy', firNumber = '' } = req.body;
    const sha256Hash = sha256Buffer(req.file.buffer);
    const storageKey = saveEncryptedObject(
      `${req.caseDoc.systemCaseId}_${Date.now()}_${req.file.originalname}`,
      req.file.buffer
    );
    const ocrText = extractOcrText(req.file.buffer, req.file.mimetype, req.file.originalname);

    const record = await PoliceRecord.create({
      caseId: req.caseDoc._id,
      uploadedByUserId: req.user._id,
      uploadedByRole: 'Client',
      recordType,
      title,
      recordSource: 'UNVERIFIED_COPY',
      disclosureClass: 'CLIENT_AND_LAWYER',
      originalFilename: req.file.originalname,
      mimeType: req.file.mimetype,
      fileSize: req.file.size,
      storageKey,
      sha256Hash,
      ocrText,
      ocrVerified: false,
      firNumber: firNumber || req.caseDoc.firNumber,
    });

    await appendAuditEvent({
      caseId: req.caseDoc._id,
      actorUserId: req.user._id,
      actorRole: req.user.role,
      action: 'CLIENT_UPLOADED_UNVERIFIED_COPY',
      resourceType: 'PoliceRecord',
      resourceId: record._id,
      details: { sha256Hash, recordType },
    });

    res.status(201).json({ record });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function initiateNocTransfer(req, res) {
  try {
    const { incomingLawyerId, reason } = req.body;
    const caseDoc = req.caseDoc;
    if (!caseDoc.activeLawyerId) {
      return res.status(400).json({ error: 'No active lawyer assigned to transfer from' });
    }
    if (!incomingLawyerId || !reason) {
      return res.status(400).json({ error: 'incomingLawyerId and reason are required' });
    }
    if (String(caseDoc.activeLawyerId) === String(incomingLawyerId)) {
      return res.status(400).json({ error: 'Incoming lawyer must be different from current active lawyer' });
    }

    const transfer = await Transfer.create({
      caseId: caseDoc._id,
      clientId: req.user._id,
      outgoingLawyerId: caseDoc.activeLawyerId,
      incomingLawyerId,
      reason,
      status: 'NOC_REQUESTED',
    });

    caseDoc.status = 'TRANSFER_PENDING';
    await caseDoc.save();

    await appendAuditEvent({
      caseId: caseDoc._id,
      actorUserId: req.user._id,
      actorRole: req.user.role,
      action: 'NOC_TRANSFER_INITIATED',
      resourceType: 'Transfer',
      resourceId: transfer._id,
      details: { outgoingLawyerId: caseDoc.activeLawyerId, incomingLawyerId },
    });

    res.status(201).json({ transfer });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

// Court-Order / Vakalatnama Substitution Override when outgoing lawyer refuses/disputes NOC
async function submitCourtOrderOverride(req, res) {
  try {
    const { transferId } = req.params;
    const { orderReferenceNumber, courtName } = req.body;
    if (!req.file || !orderReferenceNumber || !courtName) {
      return res.status(400).json({
        error: 'Court order PDF/image, orderReferenceNumber, and courtName are required',
      });
    }

    const transfer = await Transfer.findOne({
      _id: transferId,
      caseId: req.caseDoc._id,
      clientId: req.user._id,
    });
    if (!transfer) {
      return res.status(404).json({ error: 'Transfer request not found' });
    }

    const sha256Hash = sha256Buffer(req.file.buffer);
    const storageKey = saveEncryptedObject(
      `COURT_OVERRIDE_${req.caseDoc.systemCaseId}_${Date.now()}_${req.file.originalname}`,
      req.file.buffer
    );

    transfer.courtOrderOverride = {
      submitted: true,
      orderReferenceNumber,
      courtName,
      storageKey,
      sha256Hash,
      submittedAt: new Date(),
    };
    transfer.status = 'COMPLETED';
    transfer.completedAt = new Date();
    await transfer.save();

    // Close outgoing assignment and activate incoming lawyer
    await CaseAssignment.updateMany(
      { caseId: req.caseDoc._id, lawyerId: transfer.outgoingLawyerId, status: 'ACCEPTED' },
      { $set: { status: 'TRANSFERRED_OUT', endedAt: new Date(), endReason: 'Court-Order Substitution' } }
    );
    await CaseAssignment.create({
      caseId: req.caseDoc._id,
      lawyerId: transfer.incomingLawyerId,
      assignedByClientId: req.user._id,
      status: 'ACCEPTED',
      conflictCheckConfirmed: true,
      nocCleared: true,
      acceptedAt: new Date(),
    });

    req.caseDoc.activeLawyerId = transfer.incomingLawyerId;
    req.caseDoc.status = 'ACTIVE';
    await req.caseDoc.save();

    await appendAuditEvent({
      caseId: req.caseDoc._id,
      actorUserId: req.user._id,
      actorRole: req.user.role,
      action: 'COURT_ORDER_NOC_OVERRIDE_COMPLETED',
      resourceType: 'Transfer',
      resourceId: transfer._id,
      details: { orderReferenceNumber, courtName, sha256Hash },
    });

    res.json({ transfer, case: req.caseDoc });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function fileComplaint(req, res) {
  try {
    const { caseId, category, description } = req.body;
    const complaint = await Complaint.create({
      caseId: caseId || null,
      raisedByUserId: req.user._id,
      category,
      description,
    });
    await appendAuditEvent({
      caseId: caseId || null,
      actorUserId: req.user._id,
      actorRole: req.user.role,
      action: 'CLIENT_ESCALATION_FILED',
      resourceType: 'Complaint',
      resourceId: complaint._id,
      details: { category },
    });
    res.status(201).json({ complaint });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function getComplaints(req, res) {
  try {
    const complaints = await Complaint.find({ raisedByUserId: req.user._id })
      .populate('caseId', 'systemCaseId title')
      .sort({ createdAt: -1 })
      .lean();
    res.json({ complaints });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function bookConsultation(req, res) {
  try {
    const { lawyerId, caseId = null, scheduledDate, timeSlot, mode = 'VIDEO', topic } = req.body;
    if (!lawyerId || !scheduledDate || !timeSlot || !topic) {
      return res.status(400).json({ error: 'lawyerId, scheduledDate, timeSlot, and topic are required' });
    }
    const roomSlug = `vakilsab-${crypto.randomBytes(4).toString('hex')}`;
    const meetingLink = mode === 'CHAT' ? '' : `https://meet.jit.si/${roomSlug}`;

    const consultation = await Consultation.create({
      clientId: req.user._id,
      lawyerId,
      caseId: caseId || null,
      scheduledDate: new Date(scheduledDate),
      timeSlot,
      mode,
      topic,
      meetingLink,
      status: 'REQUESTED',
    });

    await appendAuditEvent({
      caseId: caseId || null,
      actorUserId: req.user._id,
      actorRole: req.user.role,
      action: 'ONLINE_CONSULTATION_BOOKED',
      resourceType: 'Consultation',
      resourceId: consultation._id,
      details: { lawyerId, scheduledDate, timeSlot, mode },
    });

    res.status(201).json({ consultation });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function getClientConsultations(req, res) {
  try {
    const consultations = await Consultation.find({ clientId: req.user._id })
      .populate('lawyerId', 'name city')
      .populate('caseId', 'systemCaseId title')
      .sort({ scheduledDate: 1 })
      .lean();

    const lawyerIds = consultations.map((c) => c.lawyerId?._id).filter(Boolean);
    const profiles = await LawyerProfile.find({ userId: { $in: lawyerIds } })
      .select('userId profilePic specialization barEnrolmentNumber')
      .lean();
    const profileMap = new Map(profiles.map((p) => [String(p.userId), p]));

    const enriched = consultations.map((c) => ({
      ...c,
      lawyerProfile: c.lawyerId?._id ? profileMap.get(String(c.lawyerId._id)) || null : null,
    }));

    res.json({ consultations: enriched });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function supportChat(req, res) {
  try {
    const { message = '', caseId = null } = req.body;
    const q = String(message).toLowerCase().trim();
    if (!q) {
      return res.status(400).json({ error: 'Message is required' });
    }

    let caseContext = null;
    if (caseId) {
      caseContext = await Case.findOne({ _id: caseId, clientId: req.user._id })
        .populate('activeLawyerId', 'name')
        .lean();
    }

    let reply = '';
    if (q.includes('noc') || q.includes('change') || q.includes('transfer')) {
      reply =
        'To change your advocate mid-case, open your case under "My Cases & Tracker" and click "Change Advocate / NOC Transfer". If your current advocate disputes the NOC, you can upload a Court Order / Vakalatnama Substitution document to complete the transfer.';
    } else if (q.includes('consult') || q.includes('appoint') || q.includes('book') || q.includes('video')) {
      reply =
        'You can book an online video, audio, or chat consultation from the "Advocate Directory (BCI Rule 36 Neutral)" tab by clicking "Book Online Consultation" on any advocate card.';
    } else if (q.includes('bns') || q.includes('ipc') || q.includes('law') || q.includes('section')) {
      reply =
        'Vakilsab applies India\'s 2024 Transitional Law Rule automatically: incidents before 1 July 2024 map to IPC / CrPC / Indian Evidence Act, while incidents on or after 1 July 2024 map to BNS / BNSS / BSA 2023.';
    } else if (q.includes('fir') || q.includes('police') || q.includes('unverified') || q.includes('upload')) {
      reply =
        'Even if a Police IO has not linked records yet, you can upload your own certified copy inside your case under "Upload Certified Copy (Unverified)". It is SHA-256 hashed, encrypted, and tagged UNVERIFIED_COPY until an IO publishes an IO_VERIFIED record.';
    } else if (q.includes('sla') || q.includes('48') || q.includes('wait') || q.includes('pending')) {
      reply =
        'Advocates have a 48-hour SLA target to review your anonymized case summary and respond. If 48 hours pass without a response, you can file an SLA_DELAY ticket under "Support & Escalations".';
    } else if (caseContext) {
      reply = `Your case ${caseContext.systemCaseId} ("${caseContext.title}") is currently ${caseContext.status} under ${caseContext.applicableRegime}. Assigned Advocate: ${caseContext.activeLawyerId?.name || 'Unassigned'}.`;
    } else {
      reply =
        'I am the Vakilsab Client Support Assistant. Ask me about booking an online consultation, checking your case status, uploading unverified FIR copies, BNS vs. IPC transitional rules, 48h SLA delays, or NOC advocate transfers.';
    }

    res.json({ reply, timestamp: new Date().toISOString() });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

module.exports = {
  discoverLawyers,
  previewStructuredFacts,
  createCase,
  assignLawyerToCase,
  getClientCases,
  getClientCaseDetail,
  uploadUnverifiedCopy,
  initiateNocTransfer,
  submitCourtOrderOverride,
  fileComplaint,
  getComplaints,
  bookConsultation,
  getClientConsultations,
  supportChat,
};
