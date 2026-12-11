import React, { useEffect, useState } from 'react';
import { FolderKanban, PlusCircle, Users, LifeBuoy, Video, ExternalLink } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useCaseSync } from '../context/CaseContext';
import LawyerDiscovery from '../components/client/LawyerDiscovery';
import SmartCaseForm from '../components/client/SmartCaseForm';
import CaseProgressTracker from '../components/client/CaseProgressTracker';
import ComplaintCenter from '../components/client/ComplaintCenter';
import SupportChatbot from '../components/client/SupportChatbot';

export default function ClientPortal() {
  const { t } = useAuth();
  const { refreshTick, triggerSync } = useCaseSync();
  const [tab, setTab] = useState('cases');
  const [cases, setCases] = useState([]);
  const [selectedCaseId, setSelectedCaseId] = useState(null);
  const [caseDetail, setCaseDetail] = useState(null);
  const [selectedLawyer, setSelectedLawyer] = useState(null);
  const [consultations, setConsultations] = useState([]);

  const loadConsultations = async () => {
    const { data } = await api.get('/client/consultations');
    setConsultations(data.consultations || []);
  };

  const loadCases = async () => {
    const { data } = await api.get('/client/cases');
    const list = data.cases || [];
    setCases(list);
    if (!selectedCaseId && list[0]) {
      setSelectedCaseId(list[0]._id);
    }
  };

  const loadCaseDetail = async (id) => {
    if (!id) return;
    const { data } = await api.get(`/client/cases/${id}`);
    setCaseDetail(data);
  };

  useEffect(() => {
    loadCases();
    loadConsultations();
    if (selectedCaseId) {
      loadCaseDetail(selectedCaseId);
    }
  }, [refreshTick]);

  useEffect(() => {
    const timer = setInterval(() => {
      loadCases();
      if (selectedCaseId) loadCaseDetail(selectedCaseId);
    }, 8000);
    return () => clearInterval(timer);
  }, [selectedCaseId]);

  useEffect(() => {
    if (selectedCaseId) {
      loadCaseDetail(selectedCaseId);
    }
  }, [selectedCaseId]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      <div className="bg-gradient-to-r from-slate-900 via-slate-900 to-indigo-950 text-white rounded-2xl p-5 shadow-lg border border-slate-800 flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-400">
            Citizen & Litigant Workspace
          </span>
          <h2 className="text-2xl font-bold font-serif-legal mt-0.5">{t.nav.clientPortal}</h2>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setTab('cases')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition ${
              tab === 'cases' ? 'bg-amber-400 text-slate-950 shadow' : 'bg-white/10 text-slate-200 hover:bg-white/20'
            }`}
          >
            <FolderKanban className="w-4 h-4" /> {t.client.myCases}
          </button>
          <button
            onClick={() => setTab('directory')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition ${
              tab === 'directory' ? 'bg-amber-400 text-slate-950 shadow' : 'bg-white/10 text-slate-200 hover:bg-white/20'
            }`}
          >
            <Users className="w-4 h-4" /> {t.client.discoverLawyers}
          </button>
          <button
            onClick={() => setTab('submit')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition ${
              tab === 'submit' ? 'bg-amber-400 text-slate-950 shadow' : 'bg-white/10 text-slate-200 hover:bg-white/20'
            }`}
          >
            <PlusCircle className="w-4 h-4" /> {t.client.submitCase}
          </button>
          <button
            onClick={() => setTab('consultations')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition ${
              tab === 'consultations' ? 'bg-amber-400 text-slate-950 shadow' : 'bg-white/10 text-slate-200 hover:bg-white/20'
            }`}
          >
            <Video className="w-4 h-4" /> Online Consultations
          </button>
          <button
            onClick={() => setTab('complaints')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition ${
              tab === 'complaints' ? 'bg-amber-400 text-slate-950 shadow' : 'bg-white/10 text-slate-200 hover:bg-white/20'
            }`}
          >
            <LifeBuoy className="w-4 h-4" /> Support & Escalations
          </button>
        </div>
      </div>

      {tab === 'directory' && (
        <LawyerDiscovery
          selectedLawyerId={selectedLawyer?.lawyerId}
          cases={cases}
          onConsultationBooked={() => {
            loadConsultations();
            setTab('consultations');
            triggerSync('CONSULTATION_BOOKED');
          }}
          onSelectLawyer={(lawyer) => {
            setSelectedLawyer(lawyer);
            setTab('submit');
          }}
        />
      )}

      {tab === 'submit' && (
        <SmartCaseForm
          selectedLawyer={selectedLawyer}
          onCaseCreated={(newCase) => {
            loadCases();
            setSelectedCaseId(newCase._id);
            setTab('cases');
            triggerSync('CASE_CREATED');
          }}
        />
      )}

      {tab === 'consultations' && (
        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Video className="w-4 h-4 text-indigo-600" />
              My Online Advocate Consultations
            </h3>
            <button
              onClick={() => setTab('directory')}
              className="text-xs font-semibold text-indigo-700 hover:underline"
            >
              + Book New Consultation
            </button>
          </div>
          {consultations.length === 0 ? (
            <p className="text-xs text-slate-500">
              No online consultations booked yet. Open the Advocate Directory to schedule one.
            </p>
          ) : (
            <div className="space-y-2.5">
              {consultations.map((con) => (
                <div
                  key={con._id}
                  className="border border-slate-200 rounded-lg p-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <div className="flex items-center gap-3">
                    {con.lawyerProfile?.profilePic ? (
                      <img
                        src={con.lawyerProfile.profilePic}
                        alt={con.lawyerId?.name}
                        className="w-10 h-10 rounded-xl object-cover border border-slate-300 shrink-0"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-xl bg-slate-900 text-amber-400 flex items-center justify-center font-bold text-sm shrink-0">
                        {con.lawyerId?.name?.charAt(0) || 'A'}
                      </div>
                    )}
                    <div>
                      <div className="font-bold text-slate-900">
                        {con.lawyerId?.name} • <span className="font-mono text-indigo-700">{con.mode}</span>
                      </div>
                      <div className="text-slate-600 mt-0.5">{con.topic}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {new Date(con.scheduledDate).toLocaleDateString()} • {con.timeSlot} • Status:{' '}
                        <span className="font-semibold text-slate-800">{con.status}</span>
                      </div>
                    </div>
                  </div>
                  {con.meetingLink && (
                    <a
                      href={con.meetingLink}
                      target="_blank"
                      rel="noreferrer"
                      className="bg-indigo-700 hover:bg-indigo-800 text-white px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1"
                    >
                      Join Online Call <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'complaints' && <ComplaintCenter cases={cases} />}

      {tab === 'cases' && (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-5">
          <div className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">My Dockets</h3>
            {cases.map((c) => (
              <div
                key={c._id}
                onClick={() => setSelectedCaseId(c._id)}
                className={`p-3 rounded-xl border cursor-pointer transition ${
                  selectedCaseId === c._id
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white border-slate-200 hover:border-slate-400'
                }`}
              >
                <div className="text-[11px] font-mono opacity-80">{c.systemCaseId}</div>
                <div className="text-xs font-bold mt-0.5">{c.title}</div>
                <div className="text-[11px] opacity-75 mt-1">{c.status}</div>
              </div>
            ))}
          </div>

          <div className="lg:col-span-3">
            <CaseProgressTracker
              detail={caseDetail}
              onRefresh={() => {
                loadCaseDetail(selectedCaseId);
                triggerSync('CLIENT_CASE_UPDATED');
              }}
            />
          </div>
        </div>
      )}

      <SupportChatbot activeCaseId={selectedCaseId} />
    </div>
  );
}
