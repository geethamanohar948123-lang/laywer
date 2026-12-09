import React from 'react';
import { ShieldCheck, ShieldAlert, FileCheck2, FileWarning } from 'lucide-react';

export default function IntegrityBadge({ sha256Hash, integrityStatus = 'VERIFIED', recordSource }) {
  const isTampered = integrityStatus === 'TAMPERED';

  return (
    <div className="flex flex-wrap items-center gap-2">
      {recordSource && (
        <span
          className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full border ${
            recordSource === 'IO_VERIFIED'
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
              : 'bg-amber-50 text-amber-800 border-amber-200'
          }`}
        >
          {recordSource === 'IO_VERIFIED' ? (
            <FileCheck2 className="w-3 h-3" />
          ) : (
            <FileWarning className="w-3 h-3" />
          )}
          {recordSource}
        </span>
      )}

      <span
        className={`inline-flex items-center gap-1 text-[11px] font-mono px-2 py-0.5 rounded-full border ${
          isTampered
            ? 'bg-red-50 text-red-700 border-red-200'
            : 'bg-slate-100 text-slate-700 border-slate-200'
        }`}
        title={sha256Hash || ''}
      >
        {isTampered ? (
          <ShieldAlert className="w-3 h-3 text-red-600" />
        ) : (
          <ShieldCheck className="w-3 h-3 text-emerald-600" />
        )}
        {isTampered ? 'TAMPERED' : 'SHA-256 VERIFIED'}
        {sha256Hash ? `: ${sha256Hash.slice(0, 10)}...` : ''}
      </span>
    </div>
  );
}
