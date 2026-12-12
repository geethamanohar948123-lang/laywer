import React, { useState } from 'react';
import { Sparkles, Pin, AlertCircle, CheckCircle2 } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';

export default function RagStatutoryPanel({ caseDoc, analyses = [], isActiveLawyer, onRefresh }) {
  const { t } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const latest = analyses[0];

  const handleRunRag = async () => {
    setLoading(true);
    setError('');
    try {
      await api.post(`/lawyer/cases/${caseDoc._id}/rag-analyze`);
      onRefresh();
    } catch (err) {
      setError(err.response?.data?.error || err.message);
    } finally {
      setLoading(false);
    }
  };

  const handlePinSection = async (s) => {
    try {
      await api.post(`/lawyer/cases/${caseDoc._id}/sections`, {
        act: s.act,
        shortCode: s.shortCode,
        section: s.section,
        title: s.title,
        source: 'AI_PINNED',
        advocateNotes: s.explanation,
      });
      onRefresh();
    } catch (err) {
      setError(err.response?.data?.error || err.message);
    }
  };

  const handleMarkReviewed = async (analysisId) => {
    await api.patch(`/lawyer/cases/${caseDoc._id}/rag-analyze/${analysisId}`, { status: 'REVIEWED' });
    onRefresh();
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-indigo-600" />
            {t.lawyer.ragPanel}
          </h4>
          <p className="text-[11px] text-slate-500">
            Transitional Filter: Incident Date {new Date(caseDoc.incidentDate).toLocaleDateString()} →{' '}
            <span className="font-mono font-semibold text-indigo-700">{caseDoc.applicableRegime}</span>
          </p>
        </div>

        <button
          onClick={handleRunRag}
          disabled={loading}
          className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold px-3.5 py-2 rounded-lg flex items-center gap-1.5"
        >
          <Sparkles className="w-3.5 h-3.5" />
          {loading ? '...' : t.lawyer.runRag}
        </button>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-xs p-2.5 rounded-lg">{error}</div>
      )}

      {!latest ? (
        <p className="text-xs text-slate-500">
          Click "Run Statutory RAG" to retrieve grounded sections from the Bare-Act corpus filtered by incident date.
        </p>
      ) : (
        <div className="space-y-3">
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-2.5 text-[11px] text-amber-900 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
            <div className="flex-1">
              <span className="font-semibold">{latest.transitionRuleApplied}</span> — {latest.disclaimer}
            </div>
            {latest.verificationStatus !== 'REVIEWED' ? (
              <button
                onClick={() => handleMarkReviewed(latest._id)}
                className="bg-amber-700 text-white px-2 py-0.5 rounded text-[10px] font-semibold shrink-0"
              >
                Mark Reviewed
              </button>
            ) : (
              <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold shrink-0">
                <CheckCircle2 className="w-3.5 h-3.5" /> Reviewed
              </span>
            )}
          </div>

          <div className="space-y-2.5">
            {latest.suggestions.map((s, idx) => (
              <div key={idx} className="border border-slate-200 rounded-lg p-3 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono font-bold bg-slate-900 text-white px-2 py-0.5 rounded">
                      {s.shortCode} {s.section}
                    </span>
                    <span className="text-xs font-semibold text-slate-900">{s.title}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-mono text-emerald-700">
                      Score: {Math.round((s.relevanceScore || 0.8) * 100)}%
                    </span>
                    {isActiveLawyer && (
                      <button
                        onClick={() => handlePinSection(s)}
                        className="bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-semibold px-2.5 py-1 rounded flex items-center gap-1"
                      >
                        <Pin className="w-3 h-3" /> Pin
                      </button>
                    )}
                  </div>
                </div>
                <p className="text-xs text-slate-600">{s.explanation}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
