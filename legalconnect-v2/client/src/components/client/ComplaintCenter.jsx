import React, { useEffect, useState } from 'react';
import { LifeBuoy, Send, CheckCircle2 } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';

export default function ComplaintCenter({ cases = [] }) {
  const { t } = useAuth();
  const [complaints, setComplaints] = useState([]);
  const [caseId, setCaseId] = useState('');
  const [category, setCategory] = useState('SLA_DELAY');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState('');

  const loadComplaints = async () => {
    const { data } = await api.get('/client/complaints');
    setComplaints(data.complaints || []);
  };

  useEffect(() => {
    loadComplaints();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMsg('');
    try {
      await api.post('/client/complaints', {
        caseId: caseId || null,
        category,
        description,
      });
      setDescription('');
      setMsg('Escalation logged and recorded in audit trail.');
      loadComplaints();
    } catch (err) {
      setMsg(err.response?.data?.error || err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
        <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
          <LifeBuoy className="w-4 h-4 text-amber-600" />
          {t.client.raiseEscalation}
        </h3>
        <p className="text-xs text-slate-500">
          Report 48h SLA delays, NOC transfer disputes, or evidence integrity concerns.
        </p>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Related Case (Optional)</label>
          <select
            value={caseId}
            onChange={(e) => setCaseId(e.target.value)}
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs"
          >
            <option value="">General Platform Issue</option>
            {cases.map((c) => (
              <option key={c._id} value={c._id}>
                {c.systemCaseId} — {c.title}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Category *</label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs"
          >
            <option value="SLA_DELAY">48h SLA Response Delay</option>
            <option value="NOC_DISPUTE">NOC Transfer Dispute</option>
            <option value="EVIDENCE_INTEGRITY">Evidence Integrity Concern</option>
            <option value="TECHNICAL">Technical Issue</option>
            <option value="OTHER">Other</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Description *</label>
          <textarea
            required
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe the issue clearly..."
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold px-4 py-2 rounded-lg flex items-center gap-1.5"
        >
          <Send className="w-3.5 h-3.5" />
          {loading ? '...' : t.client.submitEscalation}
        </button>

        {msg && (
          <p className="text-xs text-emerald-700 flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5" /> {msg}
          </p>
        )}
      </form>

      <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
        <h3 className="text-sm font-bold text-slate-900">{t.client.myEscalations}</h3>
        {complaints.length === 0 ? (
          <p className="text-xs text-slate-500">No escalations filed.</p>
        ) : (
          <div className="space-y-2.5 max-h-96 overflow-y-auto">
            {complaints.map((item) => (
              <div key={item._id} className="border border-slate-200 rounded-lg p-3 text-xs space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-mono font-semibold text-slate-800">{item.category}</span>
                  <span className="text-[11px] px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 font-semibold">
                    {item.status}
                  </span>
                </div>
                {item.caseId && (
                  <p className="text-[11px] text-indigo-700 font-mono">
                    {item.caseId.systemCaseId} — {item.caseId.title}
                  </p>
                )}
                <p className="text-slate-700">{item.description}</p>
                <p className="text-[10px] text-slate-400">
                  Filed: {new Date(item.createdAt).toLocaleString()}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
