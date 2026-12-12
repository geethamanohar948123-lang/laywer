const mongoose = require('mongoose');
const { getSupabaseAdmin, isSupabaseConfigured } = require('../config/supabase');
const User = require('../models/User');
const LawyerProfile = require('../models/LawyerProfile');
const Case = require('../models/Case');
const CaseAssignment = require('../models/CaseAssignment');
const Consultation = require('../models/Consultation');
const AuditLog = require('../models/AuditLog');

function toObjectId(idStr) {
  return mongoose.Types.ObjectId.isValid(idStr) ? new mongoose.Types.ObjectId(idStr) : undefined;
}

/**
 * Mirrors core collections to Supabase PostgreSQL when SUPABASE_URL & SUPABASE_SERVICE_ROLE_KEY are configured.
 */
async function syncCoreToSupabase() {
  if (!isSupabaseConfigured()) {
    return { synced: false, reason: 'Supabase credentials not configured' };
  }
  const supabase = getSupabaseAdmin();

  const users = await User.find().lean();
  if (users.length > 0) {
    const { error } = await supabase.from('users').upsert(
      users.map((u) => ({
        id: String(u._id),
        name: u.name,
        email: u.email,
        password_hash: u.passwordHash,
        role: u.role,
        phone: u.phone || '',
        city: u.city || 'Bengaluru',
        preferred_language: u.preferredLanguage || 'en',
        station_name: u.stationName || '',
        badge_number: u.badgeNumber || '',
        session_version: u.sessionVersion || 1,
        is_active: u.isActive !== false,
      })),
      { onConflict: 'email' }
    );
    if (error) throw new Error(`Supabase users sync failed: ${error.message}`);
  }

  const profiles = await LawyerProfile.find().lean();
  if (profiles.length > 0) {
    await supabase.from('lawyer_profiles').upsert(
      profiles.map((p) => ({
        id: String(p._id),
        user_id: String(p.userId),
        bar_enrolment_number: p.barEnrolmentNumber,
        bar_enrolment_year: p.barEnrolmentYear,
        state_bar_council: p.stateBarCouncil,
        practice_categories: p.practiceCategories || [],
        city: p.city,
        courts_practicing: p.courtsPracticing || [],
        languages: p.languages || [],
        availability_status: p.availabilityStatus || 'AVAILABLE',
        is_verified_advocate: p.isVerifiedAdvocate !== false,
      })),
      { onConflict: 'email' }
    );
  }

  const cases = await Case.find().lean();
  if (cases.length > 0) {
    await supabase.from('cases').upsert(
      cases.map((c) => ({
        id: String(c._id),
        system_case_id: c.systemCaseId,
        title: c.title,
        category: c.category,
        city: c.city,
        client_id: String(c.clientId),
        active_lawyer_id: c.activeLawyerId ? String(c.activeLawyerId) : null,
        assigned_io_id: c.assignedIoId ? String(c.assignedIoId) : null,
        fir_number: c.firNumber || '',
        cnr_number: c.cnrNumber || '',
        police_station: c.policeStation || '',
        incident_date: new Date(c.incidentDate).toISOString().slice(0, 10),
        applicable_regime: c.applicableRegime,
        raw_narrative: c.rawNarrative,
        raw_narrative_language: c.rawNarrativeLanguage || 'en',
        structured_facts: c.structuredFacts || {},
        status: c.status,
        sla_deadline: c.slaDeadline || null,
        sla_breached: Boolean(c.slaBreached),
        next_hearing_date: c.nextHearingDate || null,
      })),
      { onConflict: 'id', ignoreDuplicates: true }
    );
  }

  const assignments = await CaseAssignment.find().lean();
  if (assignments.length > 0) {
    await supabase.from('case_assignments').upsert(
      assignments.map((a) => ({
        id: String(a._id),
        case_id: String(a.caseId),
        lawyer_id: String(a.lawyerId),
        assigned_by_client_id: String(a.assignedByClientId),
        status: a.status,
        conflict_check_confirmed: Boolean(a.conflictCheckConfirmed),
        accepted_at: a.acceptedAt || null,
        ended_at: a.endedAt || null,
        end_reason: a.endReason || '',
      })),
      { onConflict: 'email' }
    );
  }

  const logs = await AuditLog.find().sort({ timestamp: 1 }).limit(200).lean();
  if (logs.length > 0) {
    await supabase.from('audit_logs').upsert(
      logs.map((l) => ({
        id: String(l._id),
        case_id: l.caseId ? String(l.caseId) : null,
        actor_user_id: l.actorUserId ? String(l.actorUserId) : null,
        actor_role: l.actorRole,
        action: l.action,
        resource_type: l.resourceType,
        resource_id: l.resourceId || '',
        details: l.details || {},
        prev_hash: l.prevHash,
        entry_hash: l.entryHash,
        timestamp: l.timestamp,
      })),
      { onConflict: 'id', ignoreDuplicates: true }
    );
  }

  return { synced: true, users: users.length, cases: cases.length, auditLogs: logs.length };
}

/**
 * Restores core users, lawyer profiles, cases, and assignments from Supabase into MongoDB
 * on startup when MongoDB is empty (e.g., Render USE_MEMORY_DB=true restart).
 */
async function restoreFromSupabase() {
  if (!isSupabaseConfigured()) {
    return { restored: false, reason: 'Supabase not configured' };
  }
  const existingUsers = await User.countDocuments();
  if (existingUsers > 0) {
    return { restored: false, reason: 'Local DB already populated' };
  }

  const supabase = getSupabaseAdmin();
  const { data: users, error: uErr } = await supabase.from('users').select('*');
  if (uErr || !users || users.length === 0) {
    return { restored: false, reason: uErr ? uErr.message : 'No users in Supabase' };
  }

  for (const u of users) {
    const _id = toObjectId(u.id);
    if (!_id) continue;
    await User.updateOne(
      { _id },
      {
        $setOnInsert: {
          _id,
          name: u.name,
          email: u.email,
          passwordHash: u.password_hash,
          role: u.role,
          phone: u.phone || '',
          city: u.city || 'Bengaluru',
          preferredLanguage: u.preferred_language || 'en',
          stationName: u.station_name || '',
          badgeNumber: u.badge_number || '',
          sessionVersion: u.session_version || 1,
          isActive: u.is_active !== false,
        },
      },
      { upsert: true }
    );
  }

  const { data: profiles } = await supabase.from('lawyer_profiles').select('*');
  for (const p of profiles || []) {
    const _id = toObjectId(p.id);
    const userId = toObjectId(p.user_id);
    if (!_id || !userId) continue;
    await LawyerProfile.updateOne(
      { _id },
      {
        $setOnInsert: {
          _id,
          userId,
          barEnrolmentNumber: p.bar_enrolment_number,
          barEnrolmentYear: p.bar_enrolment_year,
          stateBarCouncil: p.state_bar_council,
          practiceCategories: p.practice_categories || ['Criminal Defense'],
          city: p.city || 'Bengaluru',
          courtsPracticing: p.courts_practicing || [],
          languages: p.languages || ['English'],
          availabilityStatus: p.availability_status || 'AVAILABLE',
          isVerifiedAdvocate: p.is_verified_advocate !== false,
        },
      },
      { upsert: true }
    );
  }

  const { data: cases } = await supabase.from('cases').select('*');
  for (const c of cases || []) {
    const _id = toObjectId(c.id);
    const clientId = toObjectId(c.client_id);
    if (!_id || !clientId) continue;
    await Case.updateOne(
      { _id },
      {
        $setOnInsert: {
          _id,
          systemCaseId: c.system_case_id,
          title: c.title,
          category: c.category,
          city: c.city,
          clientId,
          activeLawyerId: toObjectId(c.active_lawyer_id) || null,
          assignedIoId: toObjectId(c.assigned_io_id) || null,
          firNumber: c.fir_number || '',
          cnrNumber: c.cnr_number || '',
          policeStation: c.police_station || '',
          incidentDate: new Date(c.incident_date),
          applicableRegime: c.applicable_regime,
          rawNarrative: c.raw_narrative,
          rawNarrativeLanguage: c.raw_narrative_language || 'en',
          structuredFacts: c.structured_facts || {},
          status: c.status,
          slaDeadline: c.sla_deadline ? new Date(c.sla_deadline) : null,
          slaBreached: Boolean(c.sla_breached),
          nextHearingDate: c.next_hearing_date ? new Date(c.next_hearing_date) : null,
        },
      },
      { upsert: true }
    );
  }

  const { data: assignments } = await supabase.from('case_assignments').select('*');
  for (const a of assignments || []) {
    const _id = toObjectId(a.id);
    const caseId = toObjectId(a.case_id);
    const lawyerId = toObjectId(a.lawyer_id);
    const assignedByClientId = toObjectId(a.assigned_by_client_id);
    if (!_id || !caseId || !lawyerId || !assignedByClientId) continue;
    await CaseAssignment.updateOne(
      { _id },
      {
        $setOnInsert: {
          _id,
          caseId,
          lawyerId,
          assignedByClientId,
          status: a.status,
          conflictCheckConfirmed: Boolean(a.conflict_check_confirmed),
          nocCleared: a.status === 'ACCEPTED',
          acceptedAt: a.accepted_at ? new Date(a.accepted_at) : null,
          endedAt: a.ended_at ? new Date(a.ended_at) : null,
          endReason: a.end_reason || '',
        },
      },
      { upsert: true }
    );
  }

  return {
    restored: true,
    users: users.length,
    profiles: (profiles || []).length,
    cases: (cases || []).length,
  };
}

function triggerBackgroundSync() {
  if (!isSupabaseConfigured()) return;
  syncCoreToSupabase().catch((err) => console.warn('[Supabase Sync] Background sync warning:', err.message));
}

async function checkSupabaseConnection() {
  if (!isSupabaseConfigured()) {
    return { configured: false, connected: false };
  }
  try {
    const supabase = getSupabaseAdmin();
    const { error } = await supabase.from('users').select('id').limit(1);
    if (error) {
      return { configured: true, connected: false, error: error.message };
    }
    return { configured: true, connected: true };
  } catch (err) {
    return { configured: true, connected: false, error: err.message };
  }
}

module.exports = {
  syncCoreToSupabase,
  restoreFromSupabase,
  triggerBackgroundSync,
  checkSupabaseConnection,
};
