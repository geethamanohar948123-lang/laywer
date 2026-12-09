const { getSupabaseAdmin, isSupabaseConfigured } = require('../config/supabase');
const User = require('../models/User');
const LawyerProfile = require('../models/LawyerProfile');
const Case = require('../models/Case');
const AuditLog = require('../models/AuditLog');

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
      { onConflict: 'id' }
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
      { onConflict: 'id' }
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
  checkSupabaseConnection,
};
