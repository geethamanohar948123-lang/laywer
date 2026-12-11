import React, { useState } from 'react';
import { CheckCircle2, XCircle, ShieldCheck, ArrowRightLeft } from 'lucide-react';
import api from '../../services/api';

export default function IncomingRequests({ incomingRequests = [], pendingNocs = [], onRefresh }) {
  const [conflictConfirmed, setConflictConfirmed] = useState({});
  const [loadingId, setLoadingId] = useState('');
  const [error, setError] = useState('');

  const handleRespond = async (caseId, decision) => {
    setError('');
    setLoadingId(caseId);
    try {
      await api.post(`/lawyer/cases/${caseId}/respond`, {
        decision,
        conflictCheckConfirmed: Boolean(conflictConfirmed[caseId]),
      });
      onRefresh();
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

  return (
    <div className="space-y-6">
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-xs p-3 rounded-lg">{error}</div>
      )}

      <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900">
            Incoming Case Requests (Anonymized Conflict-of-Interest Check)
          </h3>
          <button
            onClick={onRefresh}
            className="text-xs font-semibold text-indigo-700 hover:underline"
          >
            Refresh Requests
          </button>
        </div>
        {incomingRequests.length === 0 ? (
          <p className="text-xs text-slate-500">No pending incoming requests.</p>
        ) : (
          <div className="space-y-3">
            {incomingRequests.map((req) => (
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

                <div className="flex gap-2 pt-1">
                  <button
                    disabled={loadingId === req.caseId}
                    onClick={() => handleRespond(req.caseId, 'ACCEPT')}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold px-4 py-1.5 rounded-lg flex items-center gap-1.5"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Accept Case
                  </button>
                  <button
                    disabled={loadingId === req.caseId}
                    onClick={() => handleRespond(req.caseId, 'DECLINE')}
                    className="bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-semibold px-4 py-1.5 rounded-lg flex items-center gap-1.5"
                  >
                    <XCircle className="w-3.5 h-3.5" /> Decline
                  </button>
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
