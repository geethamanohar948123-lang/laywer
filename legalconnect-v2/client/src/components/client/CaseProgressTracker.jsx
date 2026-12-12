import React, { useEffect, useState } from 'react';
import { Clock, Eye, Upload, ArrowRightLeft, FileText, AlertTriangle, Download, Calendar, UserPlus, Volume2, Square, Globe } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import IntegrityBadge from '../common/IntegrityBadge';
import SecureDocViewer from '../common/SecureDocViewer';
import AuditTimeline from '../common/AuditTimeline';
import NocTransferModal from './NocTransferModal';

export default function CaseProgressTracker({ detail, onRefresh }) {
  const { t, language } = useAuth();
  const [viewingRecord, setViewingRecord] = useState(null);
  const [showNocModal, setShowNocModal] = useState(false);
  const [overviewLang, setOverviewLang] = useState(language || 'en');
  const [isSpeaking, setIsSpeaking] = useState(false);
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
  const { case: c, activeLawyerProfile = null, records = [], courtReports = [], transfers = [], auditTrail = [] } = detail;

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

  const buildMultilingualOverview = (lang) => {
    const advocate = c.activeLawyerId?.name || 'Unassigned';
    const incDate = new Date(c.incidentDate).toLocaleDateString();
    const regime = c.applicableRegime === 'NEW_CRIMINAL_LAWS_2023' ? 'BNS / BNSS / BSA 2023' : 'IPC / CrPC / Indian Evidence Act';
    const summary = c.structuredFacts?.summary || c.rawNarrative;

    if (lang === 'kn') {
      return `ಪ್ರಕರಣದ ಸಂಕ್ಷಿಪ್ತ ವಿವರಣೆ (${c.systemCaseId}): ಶೀರ್ಷಿಕೆ - ${c.title}. ಸ್ಥಿತಿ - ${c.status}. ವಕೀಲರು - ${advocate}. ಘಟನೆಯ ದಿನಾಂಕ - ${incDate}. ಅನ್ವಯವಾಗುವ ಕಾನೂನು - ${regime}. ಸಾರಾಂಶ: ${summary}`;
    }
    if (lang === 'hi') {
      return `मामले का सारांश (${c.systemCaseId}): शीर्षक - ${c.title}। स्थिति - ${c.status}। अधिवक्ता - ${advocate}। घटना की तिथि - ${incDate}। लागू कानून - ${regime}। विवरण: ${summary}`;
    }
    if (lang === 'te') {
      return `కేసు సారాంశం (${c.systemCaseId}): శీర్షిక - ${c.title}. స్థితి - ${c.status}. న్యాయవాది - ${advocate}. సంఘటన తేదీ - ${incDate}. వర్తించే చట్టం - ${regime}. వివరాలు: ${summary}`;
    }
    return `Case Overview (${c.systemCaseId}): Title — ${c.title}. Current Status — ${c.status}. Assigned Advocate — ${advocate}. Incident Date — ${incDate}. Applicable Law Regime — ${regime}. Summary: ${summary}`;
  };

  const overviewText = buildMultilingualOverview(overviewLang);

  const handleToggleAudio = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(overviewText);
    const localeMap = { en: 'en-IN', kn: 'kn-IN', hi: 'hi-IN', te: 'te-IN' };
    utterance.lang = localeMap[overviewLang] || 'en-IN';
    utterance.rate = 0.95;
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  const flowSteps = [
    {
      label: '1. Intake & AI Facts',
      done: true,
      active: c.status === 'DRAFT',
      sub: c.applicableRegime === 'NEW_CRIMINAL_LAWS_2023' ? 'BNS / BNSS / BSA' : 'IPC / CrPC / IEA',
    },
    {
      label: '2. 48h SLA & NOC Check',
      done: ['ACTIVE', 'TRANSFER_PENDING', 'CLOSED'].includes(c.status),
      active: c.status === 'PENDING_LAWYER_ACCEPTANCE',
      expired: c.status === 'EXPIRED',
      sub:
        c.status === 'EXPIRED'
          ? 'Expired (Auto-Rejected)'
          : c.status === 'PENDING_LAWYER_ACCEPTANCE'
          ? `${slaHoursLeft ?? 48}h left`
          : 'NOC & Conflict Cleared',
    },
    {
      label: '3. Active Representation',
      done: c.status === 'CLOSED' || courtReports.length > 0,
      active: ['ACTIVE', 'TRANSFER_PENDING'].includes(c.status),
      sub: c.activeLawyerId?.name || 'Awaiting Advocate',
    },
    {
      label: '4. Evidence & Resolution',
      done: c.status === 'CLOSED' || records.some((r) => r.recordSource === 'IO_VERIFIED'),
      active: records.length > 0,
      sub: `${records.length} Record(s)`,
    },
  ];

  const progressInfo = (() => {
    if (c.status === 'CLOSED') return { pct: 100, label: 'Case Resolved & Closed', barClass: 'bg-emerald-600' };
    if (['ACTIVE', 'TRANSFER_PENDING'].includes(c.status) && (courtReports.length > 0 || records.some((r) => r.recordSource === 'IO_VERIFIED'))) {
      return { pct: 85, label: 'Hearings & Verified Evidence Underway', barClass: 'bg-emerald-500' };
    }
    if (['ACTIVE', 'TRANSFER_PENDING'].includes(c.status)) {
      return { pct: 70, label: 'Active Advocate Representation', barClass: 'bg-indigo-600' };
    }
    if (c.status === 'PENDING_LAWYER_ACCEPTANCE') {
      return { pct: 45, label: 'Awaiting Advocate Acceptance (48h SLA & NOC)', barClass: 'bg-amber-500' };
    }
    if (c.status === 'EXPIRED') {
      return { pct: 25, label: '48h SLA Expired — Please Select Another Advocate', barClass: 'bg-red-500' };
    }
    return { pct: 25, label: 'Draft Saved — Ready to Assign Advocate', barClass: 'bg-slate-600' };
  })();

  const isSpecialist = (l) => {
    const cat = String(c.category || '').toLowerCase();
    return (
      (l.practiceCategories || []).some((p) => p.toLowerCase().includes(cat) || cat.includes(p.toLowerCase())) ||
      String(l.specialization || '').toLowerCase().includes(cat)
    );
  };
  const matchedLawyers = lawyers.filter(isSpecialist);
  const remainingLawyers = lawyers.filter((l) => !isSpecialist(l));

  return (
    <div className="space-y-5">
      {/* Live Process Flow Stepper & Progress Bar */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Live Case Progress & Standing
          </div>
          <div className="text-xs font-bold text-slate-900">
            {progressInfo.pct}% Complete — <span className="font-semibold text-indigo-700">{progressInfo.label}</span>
          </div>
        </div>

        <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden border border-slate-200">
          <div
            className={`h-full transition-all duration-500 rounded-full ${progressInfo.barClass}`}
            style={{ width: `${progressInfo.pct}%` }}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
          {flowSteps.map((st, idx) => (
            <div
              key={idx}
              className={`rounded-xl border p-3 text-xs transition ${
                st.expired
                  ? 'bg-red-50 border-red-300 text-red-900'
                  : st.done
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : st.active
                  ? 'bg-amber-50 border-amber-300 text-amber-950'
                  : 'bg-slate-50 border-slate-200 text-slate-500'
              }`}
            >
              <div className="font-bold">{st.label}</div>
              <div className="text-[11px] mt-0.5 opacity-85">{st.sub}</div>
            </div>
          ))}
        </div>
        {c.status === 'EXPIRED' && (
          <div className="mt-3 bg-red-50 border border-red-200 text-red-800 rounded-lg p-3 text-xs flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 text-red-600" />
            <span>
              Your previous advocate request expired after the 48-hour SLA and was automatically rejected & removed from their queue. Select another advocate below to send a new request.
            </span>
          </div>
        )}
      </div>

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
              Incident Date: {new Date(c.incidentDate).toLocaleDateString()} • FIR: {c.firNumber || 'Pending / Standalone'}
            </p>
            {c.activeLawyerId && (
              <div className="mt-2.5 inline-flex items-center gap-2.5 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2">
                {activeLawyerProfile?.profilePic ? (
                  <img
                    src={activeLawyerProfile.profilePic}
                    alt={c.activeLawyerId.name}
                    className="w-9 h-9 rounded-lg object-cover border border-slate-300 shrink-0"
                  />
                ) : (
                  <div className="w-9 h-9 rounded-lg bg-slate-900 text-amber-400 flex items-center justify-center font-bold text-xs shrink-0">
                    {c.activeLawyerId.name?.charAt(0) || 'A'}
                  </div>
                )}
                <div className="text-xs">
                  <div className="font-bold text-slate-900">{c.activeLawyerId.name}</div>
                  <div className="text-[11px] text-slate-500">
                    {activeLawyerProfile?.barEnrolmentNumber || 'Advocate'}
                    {activeLawyerProfile?.specialization ? ` • ${activeLawyerProfile.specialization}` : ''}
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {c.status === 'EXPIRED' && (
              <span className="text-xs px-3 py-1.5 rounded-lg border bg-red-50 text-red-700 border-red-200 flex items-center gap-1.5 font-semibold">
                <AlertTriangle className="w-3.5 h-3.5" />
                48h SLA Expired (Auto-Rejected)
              </span>
            )}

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

            {(!c.activeLawyerId || c.status === 'EXPIRED') && lawyers.length > 0 && (
              <div className="flex items-center gap-1.5">
                <select
                  value={assignLawyerId}
                  onChange={(e) => setAssignLawyerId(e.target.value)}
                  className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs bg-white"
                >
                  {matchedLawyers.length > 0 && (
                    <optgroup label={`Matching ${c.category} Specialists`}>
                      {matchedLawyers.map((l) => (
                        <option key={l.lawyerId} value={l.lawyerId}>
                          ★ {l.name} ({l.city})
                        </option>
                      ))}
                    </optgroup>
                  )}
                  {remainingLawyers.length > 0 && (
                    <optgroup label="Other Registered Advocates">
                      {remainingLawyers.map((l) => (
                        <option key={l.lawyerId} value={l.lawyerId}>
                          {l.name} ({l.city})
                        </option>
                      ))}
                    </optgroup>
                  )}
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

        <div className="mt-3 bg-indigo-50/60 border border-indigo-200 rounded-lg p-3 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-bold text-indigo-900 uppercase flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5" />
              Multilingual Case Overview (Text & Audio)
            </span>
            <div className="flex items-center gap-2">
              <select
                value={overviewLang}
                onChange={(e) => {
                  setOverviewLang(e.target.value);
                  if (isSpeaking && 'speechSynthesis' in window) {
                    window.speechSynthesis.cancel();
                    setIsSpeaking(false);
                  }
                }}
                className="border border-indigo-200 rounded-md px-2 py-1 text-[11px] bg-white text-slate-800"
              >
                <option value="en">English</option>
                <option value="kn">ಕನ್ನಡ (Kannada)</option>
                <option value="hi">हिन्दी (Hindi)</option>
                <option value="te">తెలుగు (Telugu)</option>
              </select>
              <button
                type="button"
                onClick={handleToggleAudio}
                className={`px-3 py-1 rounded-md text-[11px] font-semibold flex items-center gap-1 text-white ${
                  isSpeaking ? 'bg-red-600 hover:bg-red-700' : 'bg-indigo-700 hover:bg-indigo-800'
                }`}
              >
                {isSpeaking ? <Square className="w-3 h-3" /> : <Volume2 className="w-3.5 h-3.5" />}
                {isSpeaking ? 'Stop Audio' : 'Listen Overview'}
              </button>
            </div>
          </div>
          <p className="text-xs text-slate-800 leading-relaxed">{overviewText}</p>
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
