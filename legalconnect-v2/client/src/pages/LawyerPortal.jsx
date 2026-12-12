import React, { useEffect, useState } from 'react';
import { LayoutDashboard, Inbox, Briefcase, Archive, Eye, Video, UserCog, CheckCircle2 } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useCaseSync } from '../context/CaseContext';
import CommandDashboard from '../components/lawyer/CommandDashboard';
import IncomingRequests from '../components/lawyer/IncomingRequests';
import OnlineConsultations from '../components/lawyer/OnlineConsultations';
import AdvocateProfile from '../components/lawyer/AdvocateProfile';
import RagStatutoryPanel from '../components/lawyer/RagStatutoryPanel';
import RecordedSections from '../components/lawyer/RecordedSections';
import PrivateNotebook from '../components/lawyer/PrivateNotebook';
import CourtReportsLog from '../components/lawyer/CourtReportsLog';
import AdvocateHistory from '../components/lawyer/AdvocateHistory';
import IntegrityBadge from '../components/common/IntegrityBadge';
import SecureDocViewer from '../components/common/SecureDocViewer';
import AuditTimeline from '../components/common/AuditTimeline';

export default function LawyerPortal() {
  const { t } = useAuth();
  const { refreshTick, triggerSync } = useCaseSync();
  const [tab, setTab] = useState('dashboard');
  const [dashboard, setDashboard] = useState(null);
  const [activeCaseId, setActiveCaseId] = useState(null);
  const [workspace, setWorkspace] = useState(null);
  const [viewingRecord, setViewingRecord] = useState(null);

  const loadDashboard = async () => {
    const { data } = await api.get('/lawyer/dashboard');
    setDashboard(data);
    if (!activeCaseId && data.activeCases?.[0]) {
      setActiveCaseId(data.activeCases[0]._id);
    }
  };

  const loadWorkspace = async (caseId) => {
    if (!caseId) return;
    const { data } = await api.get(`/lawyer/cases/${caseId}`);
    setWorkspace(data);
  };

  useEffect(() => {
    loadDashboard();
    if (activeCaseId && tab === 'workspace') {
      loadWorkspace(activeCaseId);
    }
  }, [tab, refreshTick]);

  useEffect(() => {
    const timer = setInterval(() => {
      loadDashboard();
      if (activeCaseId && tab === 'workspace') {
        loadWorkspace(activeCaseId);
      }
    }, 8000);
    return () => clearInterval(timer);
  }, [tab, activeCaseId]);

  useEffect(() => {
    if (activeCaseId && tab === 'workspace') {
      loadWorkspace(activeCaseId);
    }
  }, [activeCaseId, tab]);

  const openCase = (caseId) => {
    setActiveCaseId(caseId);
    setTab('workspace');
  };

  const handleCloseCase = async () => {
    if (!workspace?.case?._id) return;
    const summary = window.prompt('Enter final resolution / closing remarks:', 'Matter resolved and closed');
    if (summary === null) return;
    await api.post(`/lawyer/cases/${workspace.case._id}/close`, { resolutionSummary: summary });
    await loadWorkspace(workspace.case._id);
    await loadDashboard();
    triggerSync('CASE_CLOSED');
  };

  const totalPendingCount =
    (dashboard?.incomingRequests?.length || 0) +
    (dashboard?.openRequests?.length || 0) +
    (dashboard?.pendingNocs?.length || 0);

  const pendingConsultationsCount =
    (dashboard?.consultations || []).filter((c) => c.status === 'REQUESTED').length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      <div className="bg-gradient-to-r from-slate-900 via-slate-900 to-indigo-950 text-white rounded-2xl p-5 shadow-lg border border-slate-800 flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-400">
            {t.lawyer.portalSubtitle}
          </span>
          <h2 className="text-2xl font-bold font-serif-legal mt-0.5">{t.nav.lawyerPortal}</h2>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setTab('dashboard')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition ${
              tab === 'dashboard' ? 'bg-amber-400 text-slate-950 shadow' : 'bg-white/10 text-slate-200 hover:bg-white/20'
            }`}
          >
            <LayoutDashboard className="w-4 h-4" /> {t.lawyer.dashboard}
          </button>
          <button
            onClick={() => setTab('requests')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition ${
              tab === 'requests' ? 'bg-amber-400 text-slate-950 shadow' : 'bg-white/10 text-slate-200 hover:bg-white/20'
            }`}
          >
            <Inbox className="w-4 h-4" /> {t.lawyer.incomingRequests}
            {totalPendingCount > 0 && (
              <span className="ml-1 bg-rose-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                {totalPendingCount}
              </span>
            )}
          </button>
          <button
            onClick={() => setTab('consultations')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition ${
              tab === 'consultations' ? 'bg-amber-400 text-slate-950 shadow' : 'bg-white/10 text-slate-200 hover:bg-white/20'
            }`}
          >
            <Video className="w-4 h-4" /> {t.lawyer.onlineConsultations}
            {pendingConsultationsCount > 0 && (
              <span className="ml-1 bg-rose-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                {pendingConsultationsCount}
              </span>
            )}
          </button>
          <button
            onClick={() => setTab('workspace')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition ${
              tab === 'workspace' ? 'bg-amber-400 text-slate-950 shadow' : 'bg-white/10 text-slate-200 hover:bg-white/20'
            }`}
          >
            <Briefcase className="w-4 h-4" /> {t.lawyer.myCase}
          </button>
          <button
            onClick={() => setTab('profile')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition ${
              tab === 'profile' ? 'bg-amber-400 text-slate-950 shadow' : 'bg-white/10 text-slate-200 hover:bg-white/20'
            }`}
          >
            <UserCog className="w-4 h-4" /> {t.lawyer.myProfile}
          </button>
          <button
            onClick={() => setTab('history')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition ${
              tab === 'history' ? 'bg-amber-400 text-slate-950 shadow' : 'bg-white/10 text-slate-200 hover:bg-white/20'
            }`}
          >
            <Archive className="w-4 h-4" /> {t.lawyer.history}
          </button>
        </div>
      </div>

      {tab === 'dashboard' && (
        <CommandDashboard
          dashboard={dashboard}
          onOpenCase={openCase}
          onGoToRequests={() => setTab('requests')}
          onRefresh={() => {
            loadDashboard();
            triggerSync('LAWYER_CONSULTATION_UPDATED');
          }}
        />
      )}

      {tab === 'requests' && (
        <IncomingRequests
          incomingRequests={dashboard?.incomingRequests}
          openRequests={dashboard?.openRequests}
          pendingNocs={dashboard?.pendingNocs}
          onRefresh={() => {
            loadDashboard();
            triggerSync('LAWYER_RESPONDED');
          }}
          onCaseAccepted={openCase}
        />
      )}

      {tab === 'consultations' && (
        <OnlineConsultations
          consultations={dashboard?.consultations}
          onRefresh={() => {
            loadDashboard();
            triggerSync('LAWYER_CONSULTATION_UPDATED');
          }}
        />
      )}

      {tab === 'profile' && (
        <AdvocateProfile onUpdated={() => triggerSync('LAWYER_PROFILE_UPDATED')} />
      )}

      {tab === 'history' && <AdvocateHistory onOpenCase={openCase} />}

      {tab === 'workspace' && (
        <div className="space-y-5">
          {!workspace ? (
            <div className="bg-white rounded-xl border border-slate-200 p-6 text-xs text-slate-500">
              Select an active case from the Command Dashboard or accept an incoming request.
            </div>
          ) : (
            <>
              <div className="bg-white rounded-xl border border-slate-200 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono bg-slate-100 px-2 py-0.5 rounded">
                        {workspace.case.systemCaseId}
                      </span>
                      <span
                        className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${
                          workspace.case.status === 'CLOSED'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-indigo-50 text-indigo-700 border-indigo-200'
                        }`}
                      >
                        {workspace.case.status}
                      </span>
                    </div>
                    <h3 className="text-lg font-bold text-slate-900 mt-1">{workspace.case.title}</h3>
                    <p className="text-xs text-slate-500">
                      Client: {workspace.case.clientId?.name} • Regime: {workspace.case.applicableRegime} •
                      {workspace.isActiveLawyer ? ' Active Advocate' : ' Read-Only Historical View'}
                    </p>
                  </div>
                  {workspace.isActiveLawyer && workspace.case.status !== 'CLOSED' && (
                    <button
                      onClick={handleCloseCase}
                      className="bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold px-4 py-2 rounded-lg flex items-center gap-1.5"
                    >
                      <CheckCircle2 className="w-4 h-4" /> {t.lawyer.closeCase}
                    </button>
                  )}
                </div>
                <div className="mt-3 bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs text-slate-800">
                  <span className="font-semibold">Immutable Client Narrative: </span>
                  {workspace.case.rawNarrative}
                </div>
              </div>

              <RagStatutoryPanel
                caseDoc={workspace.case}
                analyses={workspace.aiAnalyses}
                isActiveLawyer={workspace.isActiveLawyer}
                onRefresh={() => loadWorkspace(activeCaseId)}
              />

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <RecordedSections
                  caseId={workspace.case._id}
                  sections={workspace.recordedSections}
                  isActiveLawyer={workspace.isActiveLawyer}
                  onRefresh={() => loadWorkspace(activeCaseId)}
                />
                <PrivateNotebook
                  caseId={workspace.case._id}
                  notes={workspace.privateNotes}
                  onRefresh={() => loadWorkspace(activeCaseId)}
                />
              </div>

              <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
                <h4 className="text-sm font-bold text-slate-900">
                  Evidence & Police Records (Includes LAWYER_ONLY_REDACTED)
                </h4>
                {workspace.records.length === 0 ? (
                  <p className="text-xs text-slate-500">No records uploaded yet.</p>
                ) : (
                  <div className="space-y-2">
                    {workspace.records.map((rec) => (
                      <div
                        key={rec._id}
                        className="border border-slate-200 rounded-lg p-3 flex flex-wrap items-center justify-between gap-2"
                      >
                        <div className="space-y-1">
                          <div className="text-xs font-semibold text-slate-900">
                            {rec.title} ({rec.disclosureClass})
                          </div>
                          <IntegrityBadge sha256Hash={rec.sha256Hash} recordSource={rec.recordSource} />
                        </div>
                        <button
                          onClick={() => setViewingRecord(rec)}
                          className="bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-medium px-3 py-1.5 rounded-lg flex items-center gap-1"
                        >
                          <Eye className="w-3.5 h-3.5" /> Secure View
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <CourtReportsLog
                  caseId={workspace.case._id}
                  reports={workspace.courtReports}
                  isActiveLawyer={workspace.isActiveLawyer}
                  onRefresh={() => loadWorkspace(activeCaseId)}
                />
                <AuditTimeline events={workspace.auditTrail} />
              </div>
            </>
          )}
        </div>
      )}

      {viewingRecord && (
        <SecureDocViewer record={viewingRecord} onClose={() => setViewingRecord(null)} />
      )}
    </div>
  );
}
