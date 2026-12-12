import React from 'react';
import { Bell, Calendar, ArrowRightLeft, Briefcase, AlertTriangle, Video, ExternalLink } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';

export default function CommandDashboard({ dashboard, onOpenCase, onGoToRequests, onRefresh }) {
  const { t } = useAuth();
  const {
    incomingRequests = [],
    openRequests = [],
    activeCases = [],
    pendingNocs = [],
    upcomingHearings = [],
    consultations = [],
  } = dashboard || {};
  const slaBreaches = incomingRequests.filter((r) => r.slaBreached).length;
  const totalRequests = incomingRequests.length + openRequests.length;

  const handleConsultationStatus = async (id, status) => {
    await api.patch(`/lawyer/consultations/${id}`, { status });
    onRefresh?.();
  };

  const handleCloseFromDashboard = async (e, caseId) => {
    e.stopPropagation();
    const summary = window.prompt('Enter final resolution / closing remarks:', 'Matter resolved and closed');
    if (summary === null) return;
    await api.post(`/lawyer/cases/${caseId}/close`, { resolutionSummary: summary });
    onRefresh?.();
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div
          onClick={onGoToRequests}
          className="bg-white rounded-xl border border-slate-200 p-4 cursor-pointer hover:border-amber-400 transition"
        >
          <div className="flex items-center justify-between text-slate-500 text-xs">
            <span>{t.lawyer.pendingRequests}</span>
            <Bell className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-1">{totalRequests}</div>
          <p className="text-[11px] text-slate-500 mt-1">
            {slaBreaches > 0 ? (
              <span className="text-red-600 font-semibold">{slaBreaches} SLA Breached!</span>
            ) : (
              '48h SLA target active'
            )}
          </p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-center justify-between text-slate-500 text-xs">
            <span>{t.lawyer.activeCases}</span>
            <Briefcase className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-1">{activeCases.length}</div>
          <p className="text-[11px] text-slate-500 mt-1">Assigned & active dockets</p>
        </div>

        <div
          onClick={onGoToRequests}
          className="bg-white rounded-xl border border-slate-200 p-4 cursor-pointer hover:border-amber-400 transition"
        >
          <div className="flex items-center justify-between text-slate-500 text-xs">
            <span>{t.lawyer.pendingNocs}</span>
            <ArrowRightLeft className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-1">{pendingNocs.length}</div>
          <p className="text-[11px] text-slate-500 mt-1">Grant or dispute transfer</p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-center justify-between text-slate-500 text-xs">
            <span>{t.lawyer.upcomingHearings}</span>
            <Calendar className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-1">{upcomingHearings.length}</div>
          <p className="text-[11px] text-slate-500 mt-1">Next 30 days</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-4 space-y-3">
          <h3 className="text-sm font-bold text-slate-900">{t.lawyer.activeDockets}</h3>
          {activeCases.length === 0 ? (
            <p className="text-xs text-slate-500">No active cases assigned yet.</p>
          ) : (
            <div className="space-y-2">
              {activeCases.map((c) => (
                <div
                  key={c._id}
                  onClick={() => onOpenCase(c._id)}
                  className="border border-slate-200 rounded-lg p-3 hover:bg-slate-50 cursor-pointer flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-mono bg-slate-100 px-2 py-0.5 rounded">
                        {c.systemCaseId}
                      </span>
                      <span className="text-[11px] font-mono bg-slate-900 text-amber-300 px-2 py-0.5 rounded">
                        {c.applicableRegime}
                      </span>
                      {c.status === 'TRANSFER_PENDING' && (
                        <span className="text-[11px] bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full font-semibold">
                          NOC Pending
                        </span>
                      )}
                    </div>
                    <h4 className="text-sm font-semibold text-slate-900 mt-1">{c.title}</h4>
                    <p className="text-xs text-slate-500">
                      Client: {c.clientId?.name} • {c.city} • Incident:{' '}
                      {new Date(c.incidentDate).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={(e) => handleCloseFromDashboard(e, c._id)}
                      className="bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold px-3 py-1.5 rounded-lg"
                    >
                      {t.lawyer.closeCase}
                    </button>
                    <button className="text-xs font-semibold text-indigo-700 hover:underline">
                      {t.lawyer.openWorkspace}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
          <h3 className="text-sm font-bold text-slate-900">Upcoming Hearings & SLA Alerts</h3>
          {upcomingHearings.length === 0 && slaBreaches === 0 ? (
            <p className="text-xs text-slate-500">No immediate hearings or SLA alerts.</p>
          ) : (
            <div className="space-y-2">
              {slaBreaches > 0 && (
                <div className="bg-red-50 border border-red-200 text-red-700 p-2.5 rounded-lg text-xs flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  {slaBreaches} incoming case request(s) exceeded the 48-hour SLA window.
                </div>
              )}
              {upcomingHearings.map((h) => (
                <div key={h._id} className="border border-slate-200 rounded-lg p-2.5 text-xs">
                  <div className="font-semibold text-slate-800">{h.title}</div>
                  <div className="text-slate-500 mt-0.5">
                    {h.systemCaseId} • {new Date(h.nextHearingDate).toLocaleDateString()}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
        <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
          <Video className="w-4 h-4 text-indigo-600" />
          {t.lawyer.onlineConsultations}
        </h3>
        {consultations.length === 0 ? (
          <p className="text-xs text-slate-500">No online consultation appointments booked yet.</p>
        ) : (
          <div className="space-y-2">
            {consultations.map((con) => (
              <div
                key={con._id}
                className="border border-slate-200 rounded-lg p-3 flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <div>
                  <div className="font-bold text-slate-900">
                    {con.clientId?.name} • <span className="font-mono text-indigo-700">{con.mode}</span>
                  </div>
                  <div className="text-slate-600">{con.topic}</div>
                  <div className="text-[11px] text-slate-500">
                    {new Date(con.scheduledDate).toLocaleDateString()} • {con.timeSlot} • Status:{' '}
                    <span className="font-semibold text-slate-800">{con.status}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {con.status === 'REQUESTED' && (
                    <button
                      onClick={() => handleConsultationStatus(con._id, 'CONFIRMED')}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 rounded-lg font-semibold"
                    >
                      {t.lawyer.confirm}
                    </button>
                  )}
                  {con.meetingLink && (
                    <a
                      href={con.meetingLink}
                      target="_blank"
                      rel="noreferrer"
                      className="bg-indigo-700 hover:bg-indigo-800 text-white px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1"
                    >
                      {t.client.joinCall} <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
