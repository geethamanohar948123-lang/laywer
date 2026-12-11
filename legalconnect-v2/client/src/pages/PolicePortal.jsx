import React, { useEffect, useState } from 'react';
import { Shield, FileSearch, Eye } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useCaseSync } from '../context/CaseContext';
import CaseLookupBar from '../components/police/CaseLookupBar';
import EvidencePublisher from '../components/police/EvidencePublisher';
import OcrReviewDrawer from '../components/police/OcrReviewDrawer';
import IntegrityBadge from '../components/common/IntegrityBadge';
import SecureDocViewer from '../components/common/SecureDocViewer';

export default function PolicePortal() {
  const { t } = useAuth();
  const { refreshTick, triggerSync } = useCaseSync();
  const [cases, setCases] = useState([]);
  const [lastQuery, setLastQuery] = useState('');
  const [selectedCase, setSelectedCase] = useState(null);
  const [records, setRecords] = useState([]);
  const [ocrRecord, setOcrRecord] = useState(null);
  const [viewingRecord, setViewingRecord] = useState(null);

  const handleLookup = async (query = '') => {
    setLastQuery(query);
    const { data } = await api.get('/police/cases/lookup', { params: { query } });
    const list = data.cases || [];
    setCases(list);
    if (!selectedCase && list[0]) {
      selectCase(list[0]._id);
    }
  };

  const selectCase = async (caseId) => {
    const { data } = await api.get(`/police/cases/${caseId}/records`);
    setSelectedCase(data.case);
    setRecords(data.records || []);
  };

  useEffect(() => {
    handleLookup(lastQuery);
    if (selectedCase?._id) {
      selectCase(selectedCase._id);
    }
  }, [refreshTick]);

  useEffect(() => {
    const timer = setInterval(() => {
      handleLookup(lastQuery);
      if (selectedCase?._id) selectCase(selectedCase._id);
    }, 8000);
    return () => clearInterval(timer);
  }, [lastQuery, selectedCase?._id]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      <div className="bg-gradient-to-r from-slate-900 via-slate-900 to-emerald-950 text-white rounded-2xl p-5 shadow-lg border border-slate-800 flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
            Investigation Officer & Evidence Vault
          </span>
          <h2 className="text-2xl font-bold font-serif-legal mt-0.5 flex items-center gap-2.5">
            <Shield className="w-6 h-6 text-emerald-400" />
            {t.nav.policePortal}
          </h2>
        </div>
        <span className="text-xs bg-emerald-500/15 text-emerald-300 border border-emerald-400/30 px-3 py-1 rounded-full font-medium">
          Disclosure-Gated Publishing & OCR Verification
        </span>
      </div>

      <CaseLookupBar onSearch={handleLookup} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="space-y-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Matched Cases</h3>
          {cases.map((c) => (
            <div
              key={c._id}
              onClick={() => selectCase(c._id)}
              className={`p-3 rounded-xl border cursor-pointer transition ${
                selectedCase?._id === c._id
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white border-slate-200 hover:border-slate-400'
              }`}
            >
              <div className="text-[11px] font-mono opacity-80">
                {c.systemCaseId} {c.firNumber ? `• ${c.firNumber}` : ''}
              </div>
              <div className="text-xs font-bold mt-0.5">{c.title}</div>
              <div className="text-[11px] opacity-75 mt-1">{c.city} • {c.status}</div>
            </div>
          ))}
        </div>

        <div className="lg:col-span-2 space-y-4">
          {selectedCase ? (
            <>
              <EvidencePublisher
                caseDoc={selectedCase}
                onPublished={() => {
                  selectCase(selectedCase._id);
                  triggerSync('IO_EVIDENCE_PUBLISHED');
                }}
              />

              <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
                <h4 className="text-sm font-bold text-slate-900">
                  Case Evidence Ledger ({selectedCase.systemCaseId})
                </h4>
                {records.map((rec) => (
                  <div
                    key={rec._id}
                    className="border border-slate-200 rounded-lg p-3 flex flex-wrap items-center justify-between gap-2"
                  >
                    <div className="space-y-1">
                      <div className="text-xs font-bold text-slate-900">
                        {rec.title} <span className="font-normal text-slate-500">(v{rec.version})</span>
                      </div>
                      <div className="text-[11px] text-slate-600">
                        Disclosure: <span className="font-mono">{rec.disclosureClass}</span> • OCR:{' '}
                        <span className={rec.ocrVerified ? 'text-emerald-700 font-semibold' : 'text-amber-700'}>
                          {rec.ocrVerified ? 'Verified' : 'Pending Review'}
                        </span>
                      </div>
                      <IntegrityBadge sha256Hash={rec.sha256Hash} recordSource={rec.recordSource} />
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => setOcrRecord(rec)}
                        className="bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 text-xs font-medium px-3 py-1.5 rounded-lg flex items-center gap-1"
                      >
                        <FileSearch className="w-3.5 h-3.5" /> OCR Review
                      </button>
                      <button
                        onClick={() => setViewingRecord(rec)}
                        className="bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-medium px-3 py-1.5 rounded-lg flex items-center gap-1"
                      >
                        <Eye className="w-3.5 h-3.5" /> View
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="bg-white rounded-xl border border-slate-200 p-6 text-xs text-slate-500">
              Select a case to publish IO-verified evidence or review OCR text.
            </div>
          )}
        </div>
      </div>

      {ocrRecord && (
        <OcrReviewDrawer
          record={ocrRecord}
          onClose={() => setOcrRecord(null)}
          onVerified={() => selectCase(selectedCase._id)}
        />
      )}

      {viewingRecord && (
        <SecureDocViewer record={viewingRecord} onClose={() => setViewingRecord(null)} />
      )}
    </div>
  );
}
