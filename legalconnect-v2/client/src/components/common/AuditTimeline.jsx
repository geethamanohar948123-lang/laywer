import React from 'react';
import { History, Link2 } from 'lucide-react';

export default function AuditTimeline({ events = [] }) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-4">
      <div className="flex items-center justify-between mb-3">
        <h4 className="text-sm font-semibold text-slate-800 flex items-center gap-2">
          <History className="w-4 h-4 text-slate-600" />
          Chain-of-Custody Audit Ledger (Hash-Chained)
        </h4>
        <span className="text-[11px] font-mono text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
          Append-Only
        </span>
      </div>

      {events.length === 0 ? (
        <p className="text-xs text-slate-500">No audit events recorded yet.</p>
      ) : (
        <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
          {events.map((ev) => (
            <div
              key={ev._id}
              className="border-l-2 border-slate-300 pl-3 py-1 text-xs flex flex-col gap-0.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-slate-800">{ev.action}</span>
                <span className="text-[11px] text-slate-400">
                  {new Date(ev.timestamp).toLocaleString()}
                </span>
              </div>
              <div className="text-[11px] text-slate-600">
                Actor: <span className="font-medium">{ev.actorRole}</span> • Resource:{' '}
                <span className="font-mono">{ev.resourceType}</span>
              </div>
              <div className="text-[10px] font-mono text-slate-400 flex items-center gap-1 truncate">
                <Link2 className="w-3 h-3 shrink-0" />
                {ev.entryHash?.slice(0, 24)}...
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
