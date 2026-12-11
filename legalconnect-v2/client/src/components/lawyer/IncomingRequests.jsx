import React, { useState } from 'react';
import { CheckCircle2, XCircle, ShieldCheck, ArrowRightLeft } from 'lucide-react';
import api from '../../services/api';

export default function IncomingRequests({
  incomingRequests = [],
  openRequests = [],
  pendingNocs = [],
  onRefresh,
  onCaseAccepted,
}) {
  const [conflictConfirmed, setConflictConfirmed] = useState({});
  const [nocConfirmed, setNocConfirmed] = useState({});
  const [loadingId, setLoadingId] = useState('');
  const [error, setError] = useState('');

  const handleRespond = async (caseId, decision) => {
    setError('');
    setLoadingId(caseId);
    try {
      await api.post(`/lawyer/cases/${caseId}/respond`, {
        decision,
        conflictCheckConfirmed: Boolean(conflictConfirmed[caseId]),
        nocCleared: Boolean(nocConfirmed[caseId]),
      });
      await onRefresh();
      if (decision === 'ACCEPT' && onCaseAccepted) {
        onCaseAccepted(caseId);
      }
    } catch (err) {
      setError(err.response?.data?.error || err.message);
    } finally {
      setLoadingId('');
    }
  };

  const handleNoc = async (transferId, decision) => {
    setError('');
    setLoadingId(transferId);
    try {
      await api.post(`/lawyer/transfers/${transferId}/respond`, {
        decision,
        remarks: decision === 'DISPUTE' ? 'Pending fee settlement / vakalatnama clarification' : 'NOC granted',
      });
      onRefresh();
    } catch (err) {
      setError(err.response?.data?.error || err.message);
    } finally {
      setLoadingId('');
    }
  };

  const allRequests = [
    ...incomingRequests.map((r) => ({ ...r, isOpenPool: false })),
    ...openRequests.map((r) => ({ ...r, isOpenPool: true })),
  ];

  return (
    <div className="space-y-6">
      <div className="bg-slate-900 text-slate-100 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <div className="bg-slate-800/80 rounded-lg p-2.5 border border-slate-700">
          <span className="font-bold text-amber-400">Step 1:</span> Review anonymized case summary & applicable law regime.
        </div>
        <div className="bg-slate-800/80 rounded-lg p-2.5 border border-slate-700">
          <span className="font-bold text-amber-400">Step 2:</span> Confirm Conflict-of-Interest & NOC clearance before accessing client data.
        </div>
        <div className="bg-slate-800/80 rounded-lg p-2.5 border border-slate-700">
          <span className="font-bold text-emerald-400">Step 3:</span> Click <strong>Accept Case</strong> to activate & open Workspace.
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-xs p-3 rounded-lg">{error}</div>
      )}

      <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900">
            Incoming & Open Case Requests (Anonymized Conflict-of-Interest Check)
          </h3>
          <button
            onClick={onRefresh}
            className="text-xs font-semibold text-indigo-700 hover:underline"
          >
            Refresh Requests
          </button>
        </div>
        {allRequests.length === 0 ? (
          <p className="text-xs text-slate-500">No pending or open requests right now.</p>
        ) : (
          <div className="space-y-3">
            {allRequests.map((req) => (
              <div key={req.caseId} className="border border-slate-200 rounded-lg p-4 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono bg-slate-100 px-2 py-0.5 rounded">
                      {req.systemCaseId}
                    </span>
                    <span className="text-xs font-semibold text-slate-800">{req.category}</span>
                    <span className="text-[11px] font-mono bg-slate-900 text-amber-300 px-2 py-0.5 rounded">
                      {req.applicableRegime}
                    </span>
                    <span
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                        req.isOpenPool
                          ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                          : 'bg-amber-50 text-amber-800 border-amber-200'
                      }`}
                    >
                      {req.isOpenPool ? 'Open Unassigned Case' : 'Direct Request'}
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-500">
                    Incident: {new Date(req.incidentDate).toLocaleDateString()} • {req.city}
                  </span>
                </div>

                <h4 className="text-sm font-bold text-slate-900">{req.title}</h4>
                <p className="text-xs text-slate-600">{req.anonymizedSummary}</p>

                <label className="flex items-center gap-2 text-xs font-medium text-slate-800 cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={Boolean(conflictConfirmed[req.caseId])}
                    onChange={(e) =>
                      setConflictConfirmed({ ...conflictConfirmed, [req.caseId]: e.target.checked })
                    }
                    className="rounded border-slate-300"
                  />
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  I confirm no conflict of interest exists with the opposing party.
                </label>

                <label className="flex items-center gap-2 text-xs font-medium text-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(nocConfirmed[req.caseId])}
                    onChange={(e) =>
                      setNocConfirmed({ ...nocConfirmed, [req.caseId]: e.target.checked })
                    }
                    className="rounded border-slate-300"
                  />
                  <ShieldCheck className="w-4 h-4 text-indigo-600" />
                  I confirm Client Representation Consent / NOC clearance before accessing full client data.
                </label>

                <div className="flex gap-2 pt-1">
                  <button
                    disabled={loadingId === req.caseId}
                    onClick={() => handleRespond(req.caseId, 'ACCEPT')}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold px-4 py-1.5 rounded-lg flex items-center gap-1.5"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {loadingId === req.caseId ? 'Accepting...' : 'Accept Case & Open Workspace'}
                  </button>
                  {!req.isOpenPool && (
                    <button
                      disabled={loadingId === req.caseId}
                      onClick={() => handleRespond(req.caseId, 'DECLINE')}
                      className="bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-semibold px-4 py-1.5 rounded-lg flex items-center gap-1.5"
                    >
                      <XCircle className="w-3.5 h-3.5" /> Decline
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
        <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
          <ArrowRightLeft className="w-4 h-4 text-amber-600" />
          Pending NOC Transfer Requests
        </h3>
        {pendingNocs.length === 0 ? (
          <p className="text-xs text-slate-500">No pending NOC requests.</p>
        ) : (
          pendingNocs.map((noc) => (
            <div key={noc._id} className="border border-amber-200 bg-amber-50/40 rounded-lg p-4 space-y-2">
              <div className="text-xs font-bold text-slate-900">
                {noc.caseId?.systemCaseId} — {noc.caseId?.title}
              </div>
              <p className="text-xs text-slate-600">
                Client: {noc.clientId?.name} • Incoming Advocate: {noc.incomingLawyerId?.name}
              </p>
              <p className="text-xs text-slate-700">Reason: {noc.reason}</p>
              <div className="flex gap-2 pt-1">
                <button
                  disabled={loadingId === noc._id}
                  onClick={() => handleNoc(noc._id, 'GRANT')}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold px-3.5 py-1.5 rounded-lg"
                >
                  Grant NOC & Transfer
                </button>
                <button
                  disabled={loadingId === noc._id}
                  onClick={() => handleNoc(noc._id, 'DISPUTE')}
                  className="bg-red-600 hover:bg-red-700 text-white text-xs font-semibold px-3.5 py-1.5 rounded-lg"
                >
                  Dispute NOC (Requires Court Override)
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
