import React, { useState } from 'react';
import { ShieldPlus } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';

export default function EvidencePublisher({ caseDoc, onPublished }) {
  const { t } = useAuth();
  const [recordType, setRecordType] = useState('FIR');
  const [title, setTitle] = useState('');
  const [disclosureClass, setDisclosureClass] = useState('CLIENT_AND_LAWYER');
  const [firNumber, setFirNumber] = useState(caseDoc.firNumber || '');
  const [cnrNumber, setCnrNumber] = useState(caseDoc.cnrNumber || '');
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState('');

  const handlePublish = async (e) => {
    e.preventDefault();
    if (!file) return;
    setLoading(true);
    setMsg('');
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('recordType', recordType);
      fd.append('title', title || `${recordType} (${caseDoc.systemCaseId})`);
      fd.append('disclosureClass', disclosureClass);
      fd.append('firNumber', firNumber);
      fd.append('cnrNumber', cnrNumber);
      await api.post(`/police/cases/${caseDoc._id}/records`, fd);
      setTitle('');
      setFile(null);
      setMsg('Published IO_VERIFIED record with SHA-256 hash & AES-256-GCM encryption.');
      onPublished();
    } catch (err) {
      setMsg(err.response?.data?.error || err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handlePublish} className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
      <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
        <ShieldPlus className="w-4 h-4 text-emerald-600" />
        {t.police.publishEvidence}
      </h4>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <select
          value={recordType}
          onChange={(e) => setRecordType(e.target.value)}
          className="border border-slate-300 rounded-lg px-2.5 py-2 text-xs"
        >
          <option value="FIR">FIR</option>
          <option value="CHARGE_SHEET">Charge Sheet</option>
          <option value="FORENSIC_REPORT">Forensic Report</option>
          <option value="SEIZURE_MEMO">Seizure Memo</option>
          <option value="CASE_DIARY">Case Diary</option>
        </select>

        <select
          value={disclosureClass}
          onChange={(e) => setDisclosureClass(e.target.value)}
          className="border border-slate-300 rounded-lg px-2.5 py-2 text-xs"
        >
          <option value="CLIENT_AND_LAWYER">Disclosure: CLIENT_AND_LAWYER</option>
          <option value="LAWYER_ONLY_REDACTED">Disclosure: LAWYER_ONLY_REDACTED</option>
          <option value="SEALED_COURT_ONLY">Disclosure: SEALED_COURT_ONLY</option>
        </select>

        <input
          type="text"
          placeholder="Document Title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="border border-slate-300 rounded-lg px-2.5 py-2 text-xs"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <input
          type="text"
          placeholder="FIR Number"
          value={firNumber}
          onChange={(e) => setFirNumber(e.target.value)}
          className="border border-slate-300 rounded-lg px-2.5 py-2 text-xs"
        />
        <input
          type="text"
          placeholder="CNR Number"
          value={cnrNumber}
          onChange={(e) => setCnrNumber(e.target.value)}
          className="border border-slate-300 rounded-lg px-2.5 py-2 text-xs"
        />
        <input
          type="file"
          required
          onChange={(e) => setFile(e.target.files?.[0] || null)}
          className="text-xs py-1"
        />
      </div>

      <button
        type="submit"
        disabled={loading}
        className="bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold px-4 py-2 rounded-lg"
      >
        {loading ? '...' : t.police.publishBtn}
      </button>
      {msg && <p className="text-xs text-emerald-700">{msg}</p>}
    </form>
  );
}
