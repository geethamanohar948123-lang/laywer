import React, { useEffect, useState } from 'react';
import { Archive } from 'lucide-react';
import api from '../../services/api';

export default function AdvocateHistory({ onOpenCase }) {
  const [history, setHistory] = useState([]);

  useEffect(() => {
    api.get('/lawyer/history').then(({ data }) => setHistory(data.history || []));
  }, []);

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
      <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
        <Archive className="w-4 h-4 text-slate-600" />
        Advocate History (Closed & Transferred-Out Cases)
      </h3>
      {history.length === 0 ? (
        <p className="text-xs text-slate-500">No closed or transferred-out cases yet.</p>
      ) : (
        <div className="space-y-2">
          {history.map((h) => (
            <div
              key={h._id}
              onClick={() => h.caseId?._id && onOpenCase(h.caseId._id)}
              className="border border-slate-200 rounded-lg p-3 flex items-center justify-between hover:bg-slate-50 cursor-pointer text-xs"
            >
              <div>
                <div className="font-bold text-slate-900">
                  {h.caseId?.systemCaseId} — {h.caseId?.title}
                </div>
                <div className="text-slate-500">
                  Status: {h.status} • Reason: {h.endReason || 'N/A'}
                </div>
              </div>
              <span className="text-indigo-700 font-semibold">Read-Only View →</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
