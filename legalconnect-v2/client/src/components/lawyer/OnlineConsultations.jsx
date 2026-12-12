import React, { useState } from 'react';
import { Video, CheckCircle2, XCircle, ExternalLink, RefreshCw, Calendar, Clock } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';

export default function OnlineConsultations({ consultations = [], onRefresh }) {
  const { t } = useAuth();
  const [filter, setFilter] = useState('ALL');
  const [loadingId, setLoadingId] = useState('');
  const [error, setError] = useState('');

  const handleStatus = async (id, status) => {
    setError('');
    setLoadingId(id);
    try {
      await api.patch(`/lawyer/consultations/${id}`, { status });
      await onRefresh?.();
    } catch (err) {
      setError(err.response?.data?.error || err.message);
    } finally {
      setLoadingId('');
    }
  };

  const pendingCount = consultations.filter((c) => c.status === 'REQUESTED').length;
  const confirmedCount = consultations.filter((c) => c.status === 'CONFIRMED').length;

  const filtered =
    filter === 'ALL' ? consultations : consultations.filter((c) => c.status === filter);

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Video className="w-5 h-5 text-indigo-600" />
              {t.lawyer.onlineConsultations}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Pending Requests: <span className="font-semibold text-amber-700">{pendingCount}</span> • Confirmed:{' '}
              <span className="font-semibold text-emerald-700">{confirmedCount}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {['ALL', 'REQUESTED', 'CONFIRMED', 'COMPLETED', 'CANCELLED'].map((st) => (
              <button
                key={st}
                onClick={() => setFilter(st)}
                className={`px-3 py-1 rounded-lg text-[11px] font-semibold border transition ${
                  filter === st
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {st}
              </button>
            ))}
            <button
              onClick={onRefresh}
              className="px-3 py-1 rounded-lg text-[11px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100 flex items-center gap-1"
            >
              <RefreshCw className="w-3 h-3" /> {t.lawyer.refreshRequests}
            </button>
          </div>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 text-xs p-3 rounded-lg">
            {error}
          </div>
        )}

        {filtered.length === 0 ? (
          <p className="text-xs text-slate-500 py-4 text-center">
            No consultation requests matching "{filter}".
          </p>
        ) : (
          <div className="space-y-3">
            {filtered.map((con) => (
              <div
                key={con._id}
                className="border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 hover:border-slate-300 transition"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-slate-900">{con.clientId?.name || 'Client'}</span>
                    <span className="text-[11px] font-mono bg-indigo-50 text-indigo-700 border border-indigo-200 px-2 py-0.5 rounded">
                      {con.mode}
                    </span>
                    <span
                      className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${
                        con.status === 'CONFIRMED'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : con.status === 'REQUESTED'
                          ? 'bg-amber-50 text-amber-800 border-amber-200'
                          : con.status === 'CANCELLED'
                          ? 'bg-red-50 text-red-700 border-red-200'
                          : 'bg-slate-100 text-slate-700 border-slate-200'
                      }`}
                    >
                      {con.status}
                    </span>
                  </div>

                  <p className="text-xs text-slate-700 font-medium">{con.topic}</p>

                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      {new Date(con.scheduledDate).toLocaleDateString()}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {con.timeSlot}
                    </span>
                    {con.caseId && (
                      <span className="font-mono text-indigo-700">
                        Case: {con.caseId.systemCaseId}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {con.status === 'REQUESTED' && (
                    <>
                      <button
                        disabled={loadingId === con._id}
                        onClick={() => handleStatus(con._id, 'CONFIRMED')}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold px-3.5 py-1.5 rounded-lg flex items-center gap-1"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> {t.lawyer.confirm}
                      </button>
                      <button
                        disabled={loadingId === con._id}
                        onClick={() => handleStatus(con._id, 'CANCELLED')}
                        className="bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-semibold px-3 py-1.5 rounded-lg flex items-center gap-1"
                      >
                        <XCircle className="w-3.5 h-3.5" /> {t.lawyer.decline}
                      </button>
                    </>
                  )}
                  {con.status === 'CONFIRMED' && (
                    <button
                      disabled={loadingId === con._id}
                      onClick={() => handleStatus(con._id, 'COMPLETED')}
                      className="bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold px-3 py-1.5 rounded-lg"
                    >
                      {t.lawyer.markCompleted}
                    </button>
                  )}
                  {con.meetingLink && con.status !== 'CANCELLED' && (
                    <a
                      href={con.meetingLink}
                      target="_blank"
                      rel="noreferrer"
                      className="bg-indigo-700 hover:bg-indigo-800 text-white text-xs font-semibold px-3.5 py-1.5 rounded-lg flex items-center gap-1"
                    >
                      {t.client.joinCall} <ExternalLink className="w-3.5 h-3.5" />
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
