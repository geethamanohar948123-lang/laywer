import React, { useEffect, useState } from 'react';
import { FolderKanban, PlusCircle, Users, LifeBuoy } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useCaseSync } from '../context/CaseContext';
import LawyerDiscovery from '../components/client/LawyerDiscovery';
import SmartCaseForm from '../components/client/SmartCaseForm';
import CaseProgressTracker from '../components/client/CaseProgressTracker';
import ComplaintCenter from '../components/client/ComplaintCenter';

export default function ClientPortal() {
  const { t } = useAuth();
  const { refreshTick, triggerSync } = useCaseSync();
  const [tab, setTab] = useState('cases');
  const [cases, setCases] = useState([]);
  const [selectedCaseId, setSelectedCaseId] = useState(null);
  const [caseDetail, setCaseDetail] = useState(null);
  const [selectedLawyer, setSelectedLawyer] = useState(null);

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
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold text-slate-900">{t.nav.clientPortal}</h2>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setTab('cases')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 ${
              tab === 'cases' ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-700'
            }`}
          >
            <FolderKanban className="w-4 h-4" /> {t.client.myCases}
          </button>
          <button
            onClick={() => setTab('directory')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 ${
              tab === 'directory' ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-700'
            }`}
          >
            <Users className="w-4 h-4" /> {t.client.discoverLawyers}
          </button>
          <button
            onClick={() => setTab('submit')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 ${
              tab === 'submit' ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-700'
            }`}
          >
            <PlusCircle className="w-4 h-4" /> {t.client.submitCase}
          </button>
          <button
            onClick={() => setTab('complaints')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 ${
              tab === 'complaints' ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-700'
            }`}
          >
            <LifeBuoy className="w-4 h-4" /> Support & Escalations
          </button>
        </div>
      </div>

      {tab === 'directory' && (
        <LawyerDiscovery
          selectedLawyerId={selectedLawyer?.lawyerId}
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
    </div>
  );
}
