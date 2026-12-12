const Case = require('../models/Case');
const CaseAssignment = require('../models/CaseAssignment');
const LawyerProfile = require('../models/LawyerProfile');
const PoliceRecord = require('../models/PoliceRecord');
const CourtReport = require('../models/CourtReport');
const LawyerNote = require('../models/LawyerNote');
const RecordedSection = require('../models/RecordedSection');
const AIAnalysis = require('../models/AIAnalysis');
const Transfer = require('../models/Transfer');
const AuditLog = require('../models/AuditLog');
const Consultation = require('../models/Consultation');
const { appendAuditEvent } = require('../services/auditService');
const { runStatutoryRagAnalysis } = require('../services/ragClientService');
const { checkSlaBreaches } = require('../services/slaScheduler');
const { triggerBackgroundSync } = require('../services/supabaseSyncService');

async function getDashboard(req, res) {
  try {
    await checkSlaBreaches();
    const lawyerId = req.user._id;
    const pendingAssignments = await CaseAssignment.find({ lawyerId, status: 'PENDING' })
      .populate('caseId')
      .sort({ createdAt: -1 })
      .lean();

    const activeCases = await Case.find({ activeLawyerId: lawyerId, status: { $in: ['ACTIVE', 'TRANSFER_PENDING'] } })
      .populate('clientId', 'name city')
      .sort({ updatedAt: -1 })
      .lean();

    const pendingNocs = await Transfer.find({
      outgoingLawyerId: lawyerId,
      status: 'NOC_REQUESTED',
    })
      .populate('caseId', 'systemCaseId title')
      .populate('clientId', 'name')
      .populate('incomingLawyerId', 'name')
      .lean();

    const upcomingHearings = await Case.find({
      activeLawyerId: lawyerId,
      nextHearingDate: { $ne: null, $gte: new Date(Date.now() - 24 * 3600 * 1000) },
    })
      .select('systemCaseId title nextHearingDate city')
      .sort({ nextHearingDate: 1 })
      .limit(10)
      .lean();

    // Anonymize client identity on pending requests for conflict check
    const incomingRequests = pendingAssignments
      .filter((a) => a.caseId)
      .map((a) => ({
        assignmentId: a._id,
        caseId: a.caseId._id,
        systemCaseId: a.caseId.systemCaseId,
        title: a.caseId.title,
        category: a.caseId.category,
        city: a.caseId.city,
        incidentDate: a.caseId.incidentDate,
        applicableRegime: a.caseId.applicableRegime,
        slaDeadline: a.caseId.slaDeadline,
        slaBreached: a.caseId.slaBreached,
        anonymizedSummary:
          a.caseId.structuredFacts?.summary || a.caseId.rawNarrative?.slice(0, 180) || '',
        partiesInvolved: a.caseId.structuredFacts?.partiesInvolved || [],
      }));

    // Also include unassigned open cases (status: DRAFT, activeLawyerId: null) so advocates can pick them up
    const openCasesRaw = await Case.find({ status: 'DRAFT', activeLawyerId: null })
      .sort({ createdAt: -1 })
      .limit(20)
      .lean();

    const openRequests = openCasesRaw.map((c) => ({
      assignmentId: null,
      isOpenPool: true,
      caseId: c._id,
      systemCaseId: c.systemCaseId,
      title: c.title,
      category: c.category,
      city: c.city,
      incidentDate: c.incidentDate,
      applicableRegime: c.applicableRegime,
      slaDeadline: c.slaDeadline,
      slaBreached: false,
      anonymizedSummary: c.structuredFacts?.summary || c.rawNarrative?.slice(0, 180) || '',
      partiesInvolved: c.structuredFacts?.partiesInvolved || [],
    }));

    const consultations = await Consultation.find({ lawyerId })
      .populate('clientId', 'name city')
      .populate('caseId', 'systemCaseId title')
      .sort({ scheduledDate: 1 })
      .lean();

    res.json({
      incomingRequests,
      openRequests,
      activeCases,
      pendingNocs,
      upcomingHearings,
      consultations,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function respondToRequest(req, res) {
  try {
    await checkSlaBreaches();
    const { decision, conflictCheckConfirmed, nocCleared } = req.body;
    const caseDoc = req.caseDoc;
    if (caseDoc.status === 'EXPIRED') {
      return res.status(410).json({ error: 'This 48-hour case request has expired and was automatically rejected.' });
    }
    let assignment = await CaseAssignment.findOne({
      caseId: caseDoc._id,
      lawyerId: req.user._id,
      status: 'PENDING',
    });

    // Support claiming an open unassigned DRAFT case directly
    if (!assignment && caseDoc.status === 'DRAFT' && !caseDoc.activeLawyerId && decision === 'ACCEPT') {
      if (!conflictCheckConfirmed || !nocCleared) {
        return res.status(400).json({
          error: 'Both conflict-of-interest check and NOC/representation consent must be confirmed before accessing client data',
        });
      }
      assignment = await CaseAssignment.create({
        caseId: caseDoc._id,
        lawyerId: req.user._id,
        assignedByClientId: caseDoc.clientId,
        status: 'ACCEPTED',
        conflictCheckConfirmed: true,
        nocCleared: true,
        acceptedAt: new Date(),
      });
      caseDoc.status = 'ACTIVE';
      caseDoc.activeLawyerId = req.user._id;
      await caseDoc.save();

      await appendAuditEvent({
        caseId: caseDoc._id,
        actorUserId: req.user._id,
        actorRole: req.user.role,
        action: 'LAWYER_CLAIMED_AND_ACCEPTED_OPEN_CASE',
        resourceType: 'CaseAssignment',
        resourceId: assignment._id,
      });

      return res.json({ assignment, case: caseDoc });
    }

    if (!assignment) {
      return res.status(404).json({ error: 'Pending assignment not found' });
    }

    if (decision === 'ACCEPT') {
      if (!conflictCheckConfirmed || !nocCleared) {
        return res.status(400).json({
          error: 'Both conflict-of-interest check and NOC/representation consent must be confirmed before accessing client data',
        });
      }
      assignment.status = 'ACCEPTED';
      assignment.conflictCheckConfirmed = true;
      assignment.nocCleared = true;
      assignment.acceptedAt = new Date();
      await assignment.save();

      caseDoc.status = 'ACTIVE';
      caseDoc.activeLawyerId = req.user._id;
      await caseDoc.save();

      await appendAuditEvent({
        caseId: caseDoc._id,
        actorUserId: req.user._id,
        actorRole: req.user.role,
        action: 'LAWYER_ACCEPTED_CASE',
        resourceType: 'CaseAssignment',
        resourceId: assignment._id,
      });
      triggerBackgroundSync();
    } else if (decision === 'DECLINE') {
      assignment.status = 'DECLINED';
      assignment.endedAt = new Date();
      assignment.endReason = req.body.reason || 'Declined by advocate';
      await assignment.save();

      caseDoc.status = 'DECLINED';
      caseDoc.activeLawyerId = null;
      await caseDoc.save();

      await appendAuditEvent({
        caseId: caseDoc._id,
        actorUserId: req.user._id,
        actorRole: req.user.role,
        action: 'LAWYER_DECLINED_CASE',
        resourceType: 'CaseAssignment',
        resourceId: assignment._id,
      });
    } else {
      return res.status(400).json({ error: 'decision must be ACCEPT or DECLINE' });
    }

    res.json({ assignment, case: caseDoc });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function getCaseWorkspace(req, res) {
  try {
    // Enforce NOC / Representation Consent gate before exposing full client data
    const activeAssignment = await CaseAssignment.findOne({
      caseId: req.caseDoc._id,
      lawyerId: req.user._id,
      status: { $in: ['ACCEPTED', 'TRANSFERRED_OUT', 'COMPLETED'] },
    }).lean();

    if (!activeAssignment || (activeAssignment.status === 'ACCEPTED' && activeAssignment.nocCleared === false)) {
      return res.status(403).json({
        error: 'NOC & Representation Consent required before accessing client case data.',
      });
    }

    const caseDoc = await Case.findById(req.caseDoc._id)
      .populate('clientId', 'name email city phone')
      .populate('activeLawyerId', 'name email')
      .lean();

    // Lawyers see CLIENT_AND_LAWYER and LAWYER_ONLY_REDACTED (not SEALED_COURT_ONLY)
    const records = await PoliceRecord.find({
      caseId: caseDoc._id,
      disclosureClass: { $in: ['CLIENT_AND_LAWYER', 'LAWYER_ONLY_REDACTED'] },
    })
      .sort({ createdAt: -1 })
      .lean();

    const courtReports = await CourtReport.find({ caseId: caseDoc._id })
      .sort({ hearingDate: -1 })
      .lean();

    const recordedSections = await RecordedSection.find({ caseId: caseDoc._id })
      .sort({ createdAt: -1 })
      .lean();

    const aiAnalyses = await AIAnalysis.find({ caseId: caseDoc._id })
      .sort({ createdAt: -1 })
      .lean();

    // STRICT ISOLATION: Private notes are scoped ONLY to ownerLawyerId
    const privateNotes = await LawyerNote.find({
      caseId: caseDoc._id,
      ownerLawyerId: req.user._id,
    })
      .sort({ createdAt: -1 })
      .lean();

    const auditTrail = await AuditLog.find({ caseId: caseDoc._id })
      .sort({ timestamp: -1 })
      .limit(50)
      .lean();

    res.json({
      case: caseDoc,
      isActiveLawyer: Boolean(req.isActiveLawyer),
      records,
      courtReports,
      recordedSections,
      aiAnalyses,
      privateNotes,
      auditTrail,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function runRagAnalysis(req, res) {
  try {
    const caseDoc = req.caseDoc;
    const ragOutput = await runStatutoryRagAnalysis({
      narrative: caseDoc.rawNarrative,
      incidentDate: caseDoc.incidentDate,
      category: caseDoc.category,
      language: req.user.preferredLanguage || 'en',
    });

    const analysis = await AIAnalysis.create({
      caseId: caseDoc._id,
      applicableRegime: ragOutput.applicableRegime,
      transitionRuleApplied: ragOutput.transitionRuleApplied,
      summaryFacts: ragOutput.summaryFacts || [],
      suggestions: ragOutput.suggestions || [],
      disclaimer: ragOutput.disclaimer,
      modelUsed: ragOutput.modelUsed || 'gemini-2.5-flash',
      verificationStatus: 'PENDING_LAWYER_REVIEW',
    });

    await appendAuditEvent({
      caseId: caseDoc._id,
      actorUserId: req.user._id,
      actorRole: req.user.role,
      action: 'RAG_STATUTORY_ANALYSIS_GENERATED',
      resourceType: 'AIAnalysis',
      resourceId: analysis._id,
      details: { applicableRegime: analysis.applicableRegime, modelUsed: analysis.modelUsed },
    });

    res.status(201).json({ analysis });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function verifyAiAnalysis(req, res) {
  try {
    const { analysisId } = req.params;
    const { status } = req.body;
    const analysis = await AIAnalysis.findOneAndUpdate(
      { _id: analysisId, caseId: req.caseDoc._id },
      {
        verificationStatus: status === 'DISMISSED' ? 'DISMISSED' : 'REVIEWED',
        reviewedByLawyerId: req.user._id,
        reviewedAt: new Date(),
      },
      { new: true }
    );
    if (!analysis) {
      return res.status(404).json({ error: 'Analysis not found' });
    }
    res.json({ analysis });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function addRecordedSection(req, res) {
  try {
    if (!req.isActiveLawyer) {
      return res.status(403).json({ error: 'Read-only: You are no longer the active advocate on this case' });
    }
    const { act, shortCode, section, title, source = 'MANUAL', advocateNotes = '', precedents = [] } = req.body;
    const recorded = await RecordedSection.create({
      caseId: req.caseDoc._id,
      lawyerId: req.user._id,
      act,
      shortCode,
      section,
      title,
      source,
      advocateNotes,
      precedents,
    });

    await appendAuditEvent({
      caseId: req.caseDoc._id,
      actorUserId: req.user._id,
      actorRole: req.user.role,
      action: 'RECORDED_SECTION_ADDED',
      resourceType: 'RecordedSection',
      resourceId: recorded._id,
      details: { shortCode, section, source },
    });

    res.status(201).json({ recordedSection: recorded });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function deleteRecordedSection(req, res) {
  try {
    if (!req.isActiveLawyer) {
      return res.status(403).json({ error: 'Read-only access' });
    }
    await RecordedSection.deleteOne({ _id: req.params.sectionId, caseId: req.caseDoc._id });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function addPrivateNote(req, res) {
  try {
    const { title, content, tags = [] } = req.body;
    const note = await LawyerNote.create({
      caseId: req.caseDoc._id,
      ownerLawyerId: req.user._id,
      title,
      content,
      tags,
    });
    res.status(201).json({ note });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function deletePrivateNote(req, res) {
  try {
    await LawyerNote.deleteOne({
      _id: req.params.noteId,
      caseId: req.caseDoc._id,
      ownerLawyerId: req.user._id,
    });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function addCourtReport(req, res) {
  try {
    if (!req.isActiveLawyer) {
      return res.status(403).json({ error: 'Read-only: Only active advocate can log court reports' });
    }
    const { courtName, hearingDate, nextHearingDate, orderSummary, stage = 'Hearing', visibleToClient = true } = req.body;
    const report = await CourtReport.create({
      caseId: req.caseDoc._id,
      lawyerId: req.user._id,
      courtName,
      hearingDate: new Date(hearingDate),
      nextHearingDate: nextHearingDate ? new Date(nextHearingDate) : null,
      orderSummary,
      stage,
      visibleToClient: Boolean(visibleToClient),
    });

    if (nextHearingDate) {
      req.caseDoc.nextHearingDate = new Date(nextHearingDate);
      await req.caseDoc.save();
    }

    await appendAuditEvent({
      caseId: req.caseDoc._id,
      actorUserId: req.user._id,
      actorRole: req.user.role,
      action: 'COURT_REPORT_LOGGED',
      resourceType: 'CourtReport',
      resourceId: report._id,
      details: { courtName, visibleToClient: Boolean(visibleToClient) },
    });

    res.status(201).json({ report });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function respondToNoc(req, res) {
  try {
    const { transferId } = req.params;
    const { decision, remarks = '' } = req.body;
    const transfer = await Transfer.findOne({
      _id: transferId,
      outgoingLawyerId: req.user._id,
      status: 'NOC_REQUESTED',
    });
    if (!transfer) {
      return res.status(404).json({ error: 'NOC request not found' });
    }

    const caseDoc = await Case.findById(transfer.caseId);
    if (decision === 'GRANT') {
      transfer.status = 'COMPLETED';
      transfer.outgoingLawyerRemarks = remarks;
      transfer.completedAt = new Date();
      await transfer.save();

      await CaseAssignment.updateMany(
        { caseId: caseDoc._id, lawyerId: req.user._id, status: 'ACCEPTED' },
        { $set: { status: 'TRANSFERRED_OUT', endedAt: new Date(), endReason: 'NOC Granted' } }
      );
      await CaseAssignment.create({
        caseId: caseDoc._id,
        lawyerId: transfer.incomingLawyerId,
        assignedByClientId: transfer.clientId,
        status: 'ACCEPTED',
        conflictCheckConfirmed: true,
        nocCleared: true,
        acceptedAt: new Date(),
      });

      caseDoc.activeLawyerId = transfer.incomingLawyerId;
      caseDoc.status = 'ACTIVE';
      await caseDoc.save();

      await appendAuditEvent({
        caseId: caseDoc._id,
        actorUserId: req.user._id,
        actorRole: req.user.role,
        action: 'NOC_GRANTED_TRANSFER_COMPLETED',
        resourceType: 'Transfer',
        resourceId: transfer._id,
        details: { incomingLawyerId: transfer.incomingLawyerId },
      });
    } else if (decision === 'DISPUTE') {
      transfer.status = 'NOC_DISPUTED';
      transfer.outgoingLawyerRemarks = remarks || 'NOC disputed by outgoing advocate';
      await transfer.save();

      await appendAuditEvent({
        caseId: caseDoc._id,
        actorUserId: req.user._id,
        actorRole: req.user.role,
        action: 'NOC_DISPUTED_BY_LAWYER',
        resourceType: 'Transfer',
        resourceId: transfer._id,
        details: { remarks: transfer.outgoingLawyerRemarks },
      });
    } else {
      return res.status(400).json({ error: 'decision must be GRANT or DISPUTE' });
    }

    res.json({ transfer });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function getAdvocateHistory(req, res) {
  try {
    const history = await CaseAssignment.find({
      lawyerId: req.user._id,
      status: { $in: ['TRANSFERRED_OUT', 'COMPLETED', 'DECLINED'] },
    })
      .populate('caseId', 'systemCaseId title category city incidentDate status')
      .sort({ updatedAt: -1 })
      .lean();
    res.json({ history });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function updateConsultationStatus(req, res) {
  try {
    const { status, lawyerNotes = '' } = req.body;
    const allowed = ['CONFIRMED', 'COMPLETED', 'CANCELLED'];
    if (!allowed.includes(status)) {
      return res.status(400).json({ error: 'Invalid consultation status' });
    }
    const consultation = await Consultation.findOneAndUpdate(
      { _id: req.params.consultationId, lawyerId: req.user._id },
      { status, lawyerNotes },
      { new: true }
    );
    if (!consultation) {
      return res.status(404).json({ error: 'Consultation not found' });
    }
    res.json({ consultation });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function getMyProfile(req, res) {
  try {
    let profile = await LawyerProfile.findOne({ userId: req.user._id }).lean();
    if (!profile) {
      profile = await LawyerProfile.create({
        userId: req.user._id,
        barEnrolmentNumber: `BAR/${new Date().getFullYear()}/${Math.floor(1000 + Math.random() * 9000)}`,
        barEnrolmentYear: new Date().getFullYear(),
        practiceCategories: ['Criminal Defense'],
        city: req.user.city || 'Bengaluru',
        languages: ['English'],
      });
    }
    res.json({ profile, user: { name: req.user.name, email: req.user.email, city: req.user.city } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function updateMyProfile(req, res) {
  try {
    const {
      profilePic,
      specialization,
      practiceCategories,
      courtsPracticing,
      languages,
      city,
      availabilityStatus,
      barEnrolmentNumber,
      barEnrolmentYear,
      stateBarCouncil,
    } = req.body;

    if (profilePic && String(profilePic).length > 2 * 1024 * 1024) {
      return res.status(400).json({ error: 'Profile image is too large (max 2MB)' });
    }

    const update = {};
    if (profilePic !== undefined) update.profilePic = profilePic;
    if (specialization !== undefined) update.specialization = String(specialization).trim();
    if (Array.isArray(practiceCategories) && practiceCategories.length > 0) {
      update.practiceCategories = practiceCategories;
    }
    if (Array.isArray(courtsPracticing)) update.courtsPracticing = courtsPracticing;
    if (Array.isArray(languages) && languages.length > 0) update.languages = languages;
    if (city) update.city = city.trim();
    if (availabilityStatus) update.availabilityStatus = availabilityStatus;
    if (barEnrolmentNumber) update.barEnrolmentNumber = barEnrolmentNumber.trim();
    if (barEnrolmentYear) update.barEnrolmentYear = Number(barEnrolmentYear);
    if (stateBarCouncil) update.stateBarCouncil = stateBarCouncil.trim();

    const profile = await LawyerProfile.findOneAndUpdate(
      { userId: req.user._id },
      { $set: update },
      { new: true }
    );
    if (!profile) {
      return res.status(404).json({ error: 'Advocate profile not found' });
    }

    await appendAuditEvent({
      actorUserId: req.user._id,
      actorRole: req.user.role,
      action: 'LAWYER_PROFILE_UPDATED',
      resourceType: 'LawyerProfile',
      resourceId: profile._id,
    });
    triggerBackgroundSync();

    res.json({ profile });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function closeCase(req, res) {
  try {
    if (!req.isActiveLawyer) {
      return res.status(403).json({ error: 'Only the active advocate can close this case' });
    }
    const { resolutionSummary = 'Case resolved and closed by advocate' } = req.body || {};
    const caseDoc = req.caseDoc;
    caseDoc.status = 'CLOSED';
    await caseDoc.save();

    await CaseAssignment.updateMany(
      { caseId: caseDoc._id, lawyerId: req.user._id, status: 'ACCEPTED' },
      { $set: { status: 'COMPLETED', endedAt: new Date(), endReason: resolutionSummary } }
    );

    await appendAuditEvent({
      caseId: caseDoc._id,
      actorUserId: req.user._id,
      actorRole: req.user.role,
      action: 'CASE_CLOSED_BY_LAWYER',
      resourceType: 'Case',
      resourceId: caseDoc.systemCaseId,
      details: { resolutionSummary },
    });
    triggerBackgroundSync();

    res.json({ case: caseDoc });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

module.exports = {
  getDashboard,
  respondToRequest,
  getCaseWorkspace,
  runRagAnalysis,
  verifyAiAnalysis,
  addRecordedSection,
  deleteRecordedSection,
  addPrivateNote,
  deletePrivateNote,
  addCourtReport,
  respondToNoc,
  getAdvocateHistory,
  updateConsultationStatus,
  getMyProfile,
  updateMyProfile,
  closeCase,
};
