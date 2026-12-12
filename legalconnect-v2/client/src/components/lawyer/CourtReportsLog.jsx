import React, { useState } from 'react';
import { Gavel, Eye, EyeOff, Plus } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';

export default function CourtReportsLog({ caseId, reports = [], isActiveLawyer, onRefresh }) {
  const { t } = useAuth();
  const [form, setForm] = useState({
    courtName: '',
    hearingDate: new Date().toISOString().slice(0, 10),
    nextHearingDate: '',
    orderSummary: '',
    stage: 'Hearing',
    visibleToClient: true,
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    await api.post(`/lawyer/cases/${caseId}/court-reports`, form);
    setForm({ ...form, courtName: '', orderSummary: '', nextHearingDate: '' });
    onRefresh();
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-4">
      <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
        <Gavel className="w-4 h-4 text-slate-600" />
        {t.lawyer.courtReports}
      </h4>

      {isActiveLawyer && (
        <form onSubmit={handleSubmit} className="border border-slate-200 rounded-lg p-3 space-y-2.5 bg-slate-50">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input
              required
              placeholder="Court Name"
              value={form.courtName}
              onChange={(e) => setForm({ ...form, courtName: e.target.value })}
              className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs bg-white"
            />
            <input
              required
              type="date"
              value={form.hearingDate}
              onChange={(e) => setForm({ ...form, hearingDate: e.target.value })}
              className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs bg-white"
            />
            <input
              type="date"
              placeholder="Next Hearing Date"
              value={form.nextHearingDate}
              onChange={(e) => setForm({ ...form, nextHearingDate: e.target.value })}
              className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs bg-white"
            />
          </div>
          <textarea
            required
            rows={2}
            placeholder="Order / Proceedings Summary..."
            value={form.orderSummary}
            onChange={(e) => setForm({ ...form, orderSummary: e.target.value })}
            className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs bg-white"
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={form.visibleToClient}
                onChange={(e) => setForm({ ...form, visibleToClient: e.target.checked })}
              />
              {t.lawyer.shareWithClient}
            </label>
            <button
              type="submit"
              className="bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold px-3.5 py-1.5 rounded-lg flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> {t.lawyer.logCourtReport}
            </button>
          </div>
        </form>
      )}

      <div className="space-y-2">
        {reports.map((r) => (
          <div key={r._id} className="border border-slate-200 rounded-lg p-3 text-xs space-y-1">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-900">{r.courtName}</span>
              <span className="flex items-center gap-1 text-[11px] text-slate-500">
                {r.visibleToClient ? (
                  <Eye className="w-3.5 h-3.5 text-emerald-600" />
                ) : (
                  <EyeOff className="w-3.5 h-3.5 text-slate-400" />
                )}
                {r.visibleToClient ? 'Shared with Client' : 'Advocate Only'}
              </span>
            </div>
            <p className="text-slate-700">{r.orderSummary}</p>
            <p className="text-[11px] text-slate-500">
              Hearing: {new Date(r.hearingDate).toLocaleDateString()}
              {r.nextHearingDate ? ` • Next: ${new Date(r.nextHearingDate).toLocaleDateString()}` : ''}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
