import React, { useEffect, useState } from 'react';
import { Clock, Eye, Upload, ArrowRightLeft, FileText, AlertTriangle, Download, Calendar, UserPlus } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import IntegrityBadge from '../common/IntegrityBadge';
import SecureDocViewer from '../common/SecureDocViewer';
import AuditTimeline from '../common/AuditTimeline';
import NocTransferModal from './NocTransferModal';

export default function CaseProgressTracker({ detail, onRefresh }) {
  const { t } = useAuth();
  const [viewingRecord, setViewingRecord] = useState(null);
  const [showNocModal, setShowNocModal] = useState(false);
  const [uploadFile, setUploadFile] = useState(null);
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadType, setUploadType] = useState('FIR');
  const [uploading, setUploading] = useState(false);
  const [uploadMsg, setUploadMsg] = useState('');
  const [lawyers, setLawyers] = useState([]);
  const [assignLawyerId, setAssignLawyerId] = useState('');
  const [assigning, setAssigning] = useState(false);

  useEffect(() => {
    api.get('/client/lawyers').then(({ data }) => {
      const list = data.lawyers || [];
      setLawyers(list);
      if (list[0]) setAssignLawyerId(list[0].lawyerId);
    }).catch(() => {});
  }, []);

  const handleAssignLawyer = async () => {
    if (!assignLawyerId || !detail?.case?._id) return;
    setAssigning(true);
    try {
      await api.post(`/client/cases/${detail.case._id}/assign-lawyer`, { lawyerId: assignLawyerId });
      onRefresh();
    } finally {
      setAssigning(false);
    }
  };

  if (!detail) return null;
  const { case: c, records = [], courtReports = [], transfers = [], auditTrail = [] } = detail;

  const slaHoursLeft = c.slaDeadline
    ? Math.max(0, Math.round((new Date(c.slaDeadline) - Date.now()) / 3600000))
    : null;

  const handleDownloadBrief = () => {
    const lines = [
      `VAKILSAB — CLIENT CASE BRIEF`,
      `System Case ID: ${c.systemCaseId}`,
      `Title: ${c.title}`,
      `Category: ${c.category} | City: ${c.city}`,
      `Status: ${c.status} | Regime: ${c.applicableRegime}`,
      `Incident Date: ${new Date(c.incidentDate).toLocaleDateString()}`,
      `FIR Number: ${c.firNumber || 'N/A'} | CNR: ${c.cnrNumber || 'N/A'}`,
      `Active Advocate: ${c.activeLawyerId?.name || 'Unassigned'}`,
      ``,
      `--- IMMUTABLE RAW NARRATIVE ---`,
      c.rawNarrative,
      ``,
      `--- CONFIRMED STRUCTURED FACTS ---`,
      c.structuredFacts?.summary || 'N/A',
      ...(c.structuredFacts?.timeline || []),
      ``,
      `--- EVIDENCE & RECORDS (SHA-256) ---`,
      ...records.map((r) => `- ${r.title} [${r.recordSource}] SHA256:${r.sha256Hash}`),
      ``,
      `--- SHARED COURT REPORTS ---`,
      ...courtReports.map((rep) => `- ${new Date(rep.hearingDate).toLocaleDateString()} (${rep.courtName}): ${rep.orderSummary}`),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${c.systemCaseId}_CaseBrief.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleUploadCopy = async (e) => {
    e.preventDefault();
    if (!uploadFile) return;
    setUploading(true);
    setUploadMsg('');
    try {
      const formData = new FormData();
      formData.append('file', uploadFile);
      formData.append('title', uploadTitle || uploadFile.name);
      formData.append('recordType', uploadType);
      await api.post(`/client/cases/${c._id}/records`, formData);
      setUploadFile(null);
      setUploadTitle('');
      setUploadMsg('Uploaded as UNVERIFIED_COPY with SHA-256 hash.');
      onRefresh();
    } catch (err) {
      setUploadMsg(err.response?.data?.error || err.message);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header Summary */}
      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono bg-slate-100 px-2 py-0.5 rounded text-slate-700">
                {c.systemCaseId}
              </span>
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                {c.status}
              </span>
              <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-900 text-amber-300">
                {c.applicableRegime}
              </span>
            </div>
            <h3 className="text-lg font-bold text-slate-900 mt-2">{c.title}</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Advocate: <span className="font-semibold text-slate-700">{c.activeLawyerId?.name || 'Unassigned'}</span> •
              Incident Date: {new Date(c.incidentDate).toLocaleDateString()} • FIR: {c.firNumber || 'Pending / Standalone'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {c.status === 'PENDING_LAWYER_ACCEPTANCE' && (
              <span
                className={`text-xs px-3 py-1.5 rounded-lg border flex items-center gap-1.5 font-medium ${
                  c.slaBreached
                    ? 'bg-red-50 text-red-700 border-red-200'
                    : 'bg-amber-50 text-amber-800 border-amber-200'
                }`}
              >
                {c.slaBreached ? <AlertTriangle className="w-3.5 h-3.5" /> : <Clock className="w-3.5 h-3.5" />}
                {c.slaBreached ? '48h SLA Breached' : `48h SLA: ${slaHoursLeft}h remaining`}
              </span>
            )}

            {c.nextHearingDate && (
              <span className="text-xs px-3 py-1.5 rounded-lg border bg-emerald-50 text-emerald-800 border-emerald-200 flex items-center gap-1.5 font-medium">
                <Calendar className="w-3.5 h-3.5" />
                Next Hearing: {new Date(c.nextHearingDate).toLocaleDateString()}
              </span>
            )}

            <button
              onClick={handleDownloadBrief}
              className="bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold px-3 py-2 rounded-lg flex items-center gap-1.5 border border-slate-200"
            >
              <Download className="w-3.5 h-3.5" /> Case Brief
            </button>

            {!c.activeLawyerId && lawyers.length > 0 && (
              <div className="flex items-center gap-1.5">
                <select
                  value={assignLawyerId}
                  onChange={(e) => setAssignLawyerId(e.target.value)}
                  className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs bg-white"
                >
                  {lawyers.map((l) => (
                    <option key={l.lawyerId} value={l.lawyerId}>
                      {l.name} ({l.city})
                    </option>
                  ))}
                </select>
                <button
                  onClick={handleAssignLawyer}
                  disabled={assigning}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold px-3 py-1.5 rounded-lg flex items-center gap-1"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  {assigning ? 'Sending...' : 'Send Request'}
                </button>
              </div>
            )}

            {c.activeLawyerId && (
              <button
                onClick={() => setShowNocModal(true)}
                className="bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold px-3.5 py-2 rounded-lg flex items-center gap-1.5"
              >
                <ArrowRightLeft className="w-3.5 h-3.5" />
                {t.client.changeLawyer}
              </button>
            )}
          </div>
        </div>

        <div className="mt-4 bg-slate-50 border border-slate-200 rounded-lg p-3">
          <p className="text-[11px] font-semibold text-slate-500 uppercase">Immutable Raw Intake Narrative</p>
          <p className="text-xs text-slate-800 mt-1">{c.rawNarrative}</p>
        </div>
      </div>

      {/* Evidence & FIR Records + Standalone Unverified Upload */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-4 space-y-3">
          <h4 className="text-sm font-bold text-slate-800 flex items-center gap-2">
            <FileText className="w-4 h-4 text-slate-600" />
            Case Records & Evidence (Disclosure-Gated)
          </h4>
          {records.length === 0 ? (
            <p className="text-xs text-slate-500">
              No records yet. Upload a certified copy on the right even if Police IO has not linked records.
            </p>
          ) : (
            <div className="space-y-2.5">
              {records.map((rec) => (
                <div
                  key={rec._id}
                  className="border border-slate-200 rounded-lg p-3 flex flex-wrap items-center justify-between gap-2"
                >
                  <div className="space-y-1">
                    <div className="text-xs font-semibold text-slate-900">
                      {rec.title} <span className="text-slate-400 font-normal">(v{rec.version})</span>
                    </div>
                    <IntegrityBadge sha256Hash={rec.sha256Hash} recordSource={rec.recordSource} />
                  </div>
                  <button
                    onClick={() => setViewingRecord(rec)}
                    className="bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-medium px-3 py-1.5 rounded-lg flex items-center gap-1.5"
                  >
                    <Eye className="w-3.5 h-3.5" /> Secure View
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <form onSubmit={handleUploadCopy} className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
          <h4 className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
            <Upload className="w-4 h-4 text-amber-600" />
            {t.client.uploadCopy}
          </h4>
          <p className="text-[11px] text-slate-500">
            Standalone Resilience: Tagged <code className="font-mono">UNVERIFIED_COPY</code> until IO publishes an official{' '}
            <code className="font-mono">IO_VERIFIED</code> record.
          </p>
          <select
            value={uploadType}
            onChange={(e) => setUploadType(e.target.value)}
            className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
          >
            <option value="FIR">FIR Copy</option>
            <option value="COURT_FILING">Court Filing</option>
            <option value="OTHER">Supporting Document</option>
          </select>
          <input
            type="text"
            placeholder="Document Title"
            value={uploadTitle}
            onChange={(e) => setUploadTitle(e.target.value)}
            className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
          />
          <input
            type="file"
            required
            onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
            className="w-full text-xs"
          />
          <button
            type="submit"
            disabled={uploading}
            className="w-full bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold py-2 rounded-lg"
          >
            {uploading ? 'Encrypting & Hashing...' : 'Upload Unverified Copy'}
          </button>
          {uploadMsg && <p className="text-[11px] text-emerald-700">{uploadMsg}</p>}
        </form>
      </div>

      {/* Shared Court Reports & Audit Trail */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
          <h4 className="text-sm font-bold text-slate-800">Shared Court Reports & Hearings</h4>
          {courtReports.length === 0 ? (
            <p className="text-xs text-slate-500">No court reports shared yet.</p>
          ) : (
            courtReports.map((rep) => (
              <div key={rep._id} className="border border-slate-200 rounded-lg p-3 text-xs space-y-1">
                <div className="flex justify-between font-semibold text-slate-800">
                  <span>{rep.courtName}</span>
                  <span>{new Date(rep.hearingDate).toLocaleDateString()}</span>
                </div>
                <p className="text-slate-600">{rep.orderSummary}</p>
                {rep.nextHearingDate && (
                  <p className="text-[11px] text-indigo-700 font-medium">
                    Next Hearing: {new Date(rep.nextHearingDate).toLocaleDateString()}
                  </p>
                )}
              </div>
            ))
          )}
        </div>

        <AuditTimeline events={auditTrail} />
      </div>

      {viewingRecord && (
        <SecureDocViewer record={viewingRecord} onClose={() => setViewingRecord(null)} />
      )}

      {showNocModal && (
        <NocTransferModal
          caseDoc={c}
          transfers={transfers}
          onClose={() => setShowNocModal(false)}
          onSuccess={() => {
            setShowNocModal(false);
            onRefresh();
          }}
        />
      )}
    </div>
  );
}
