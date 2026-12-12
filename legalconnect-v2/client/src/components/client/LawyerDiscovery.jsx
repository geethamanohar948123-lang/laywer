import React, { useEffect, useState } from 'react';
import { Search, Scale, CheckCircle2, Info, FileText, Video, X } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import ConsultationModal from './ConsultationModal';

export default function LawyerDiscovery({ selectedLawyerId, onSelectLawyer, cases = [], onConsultationBooked }) {
  const { t } = useAuth();
  const [lawyers, setLawyers] = useState([]);
  const [notice, setNotice] = useState('');
  const [briefLawyer, setBriefLawyer] = useState(null);
  const [consultLawyer, setConsultLawyer] = useState(null);
  const [filters, setFilters] = useState({
    category: '',
    city: '',
    language: '',
    minEnrolmentYear: '',
  });
  const [loading, setLoading] = useState(false);

  const fetchLawyers = async () => {
    setLoading(true);
    try {
      const params = {};
      if (filters.category) params.category = filters.category;
      if (filters.city) params.city = filters.city;
      if (filters.language) params.language = filters.language;
      if (filters.minEnrolmentYear) params.minEnrolmentYear = filters.minEnrolmentYear;
      const { data } = await api.get('/client/lawyers', { params });
      setLawyers(data.lawyers || []);
      setNotice(data.bciRule36Notice || '');
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLawyers();
  }, []);

  return (
    <div className="space-y-4">
      <div className="bg-slate-900 text-slate-100 rounded-xl p-4 flex items-start gap-3">
        <Info className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
        <div>
          <h3 className="text-sm font-semibold">{t.client.discoverLawyers}</h3>
          <p className="text-xs text-slate-300 mt-0.5">
            {notice ||
              'BCI Rule 36 Compliant: Advocates are listed in neutral, unranked order without ratings, paid boosts, or promotional badges.'}
          </p>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-4 grid grid-cols-1 sm:grid-cols-4 gap-3">
        <select
          value={filters.category}
          onChange={(e) => setFilters({ ...filters, category: e.target.value })}
          className="border border-slate-300 rounded-lg px-3 py-2 text-xs"
        >
          <option value="">All Practice Categories</option>
          <option value="Cyber Crime">Cyber Crime</option>
          <option value="Criminal Defense">Criminal Defense</option>
          <option value="Economic Offences">Economic Offences</option>
          <option value="Bail & Anticipatory Bail">Bail & Anticipatory Bail</option>
          <option value="Property & Civil">Property & Civil</option>
        </select>

        <input
          type="text"
          placeholder="City (e.g., Bengaluru)"
          value={filters.city}
          onChange={(e) => setFilters({ ...filters, city: e.target.value })}
          className="border border-slate-300 rounded-lg px-3 py-2 text-xs"
        />

        <select
          value={filters.language}
          onChange={(e) => setFilters({ ...filters, language: e.target.value })}
          className="border border-slate-300 rounded-lg px-3 py-2 text-xs"
        >
          <option value="">All Languages</option>
          <option value="English">English</option>
          <option value="Kannada">Kannada</option>
          <option value="Hindi">Hindi</option>
          <option value="Telugu">Telugu</option>
        </select>

        <div className="flex gap-2">
          <input
            type="number"
            placeholder="Enrolled >= Year"
            value={filters.minEnrolmentYear}
            onChange={(e) => setFilters({ ...filters, minEnrolmentYear: e.target.value })}
            className="border border-slate-300 rounded-lg px-3 py-2 text-xs w-full"
          />
          <button
            onClick={fetchLawyers}
            className="bg-slate-900 hover:bg-slate-800 text-white px-3 py-2 rounded-lg text-xs font-medium flex items-center gap-1 shrink-0"
          >
            <Search className="w-3.5 h-3.5" /> {t.client.filter}
          </button>
        </div>
      </div>

      {loading ? (
        <p className="text-xs text-slate-500">Loading neutral advocate directory...</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {lawyers.map((lawyer) => {
            const isSelected = selectedLawyerId === lawyer.lawyerId;
            return (
              <div
                key={lawyer.lawyerId}
                className={`bg-white rounded-xl border p-4 flex flex-col justify-between transition ${
                  isSelected ? 'border-amber-500 ring-2 ring-amber-200' : 'border-slate-200'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      {lawyer.profilePic ? (
                        <img
                          src={lawyer.profilePic}
                          alt={lawyer.name}
                          className="w-11 h-11 rounded-xl object-cover border border-slate-300 shrink-0"
                        />
                      ) : (
                        <div className="w-11 h-11 rounded-xl bg-slate-900 text-amber-400 flex items-center justify-center shrink-0 font-bold text-sm">
                          {lawyer.name?.charAt(0) || 'A'}
                        </div>
                      )}
                      <div>
                        <h4 className="text-sm font-bold text-slate-900">{lawyer.name}</h4>
                        <p className="text-[11px] font-mono text-slate-500">
                          {lawyer.barEnrolmentNumber} • Enrolled {lawyer.barEnrolmentYear}
                        </p>
                      </div>
                    </div>
                    <Scale className="w-4 h-4 text-slate-400 shrink-0" />
                  </div>

                  {lawyer.specialization && (
                    <p className="text-xs font-medium text-indigo-800 bg-indigo-50 border border-indigo-100 rounded-lg px-2.5 py-1.5">
                      {lawyer.specialization}
                    </p>
                  )}

                  <p className="text-xs text-slate-600">
                    {lawyer.stateBarCouncil} • {lawyer.city}
                  </p>

                  <div className="flex flex-wrap gap-1">
                    {lawyer.practiceCategories.map((cat) => (
                      <span
                        key={cat}
                        className="text-[10px] bg-slate-100 text-slate-700 px-2 py-0.5 rounded-full border border-slate-200"
                      >
                        {cat}
                      </span>
                    ))}
                  </div>

                  <p className="text-[11px] text-slate-500">
                    Languages: {lawyer.languages.join(', ')}
                  </p>
                </div>

                <div className="mt-4 space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setBriefLawyer(lawyer)}
                      className="py-1.5 px-2 rounded-lg text-[11px] font-semibold border border-slate-300 text-slate-700 hover:bg-slate-50 flex items-center justify-center gap-1"
                    >
                      <FileText className="w-3.5 h-3.5" /> {t.client.advocateBrief}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConsultLawyer(lawyer)}
                      className="py-1.5 px-2 rounded-lg text-[11px] font-semibold bg-indigo-50 text-indigo-800 border border-indigo-200 hover:bg-indigo-100 flex items-center justify-center gap-1"
                    >
                      <Video className="w-3.5 h-3.5" /> {t.client.consultOnline}
                    </button>
                  </div>

                  {onSelectLawyer && (
                    <button
                      onClick={() => onSelectLawyer(lawyer)}
                      className={`w-full py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition ${
                        isSelected
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-900 hover:bg-slate-800 text-white'
                      }`}
                    >
                      {isSelected && <CheckCircle2 className="w-3.5 h-3.5" />}
                      {isSelected ? t.client.selectedAdvocate : t.client.selectAdvocate}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {briefLawyer && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden">
            <div className="bg-slate-900 text-white px-5 py-3.5 flex items-center justify-between">
              <h3 className="text-sm font-semibold flex items-center gap-2">
                <Scale className="w-4 h-4 text-amber-400" />
                Advocate Brief (BCI Rule 36 Neutral Profile)
              </h3>
              <button onClick={() => setBriefLawyer(null)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div className="flex items-center gap-3">
                {briefLawyer.profilePic ? (
                  <img
                    src={briefLawyer.profilePic}
                    alt={briefLawyer.name}
                    className="w-14 h-14 rounded-2xl object-cover border border-slate-300 shrink-0"
                  />
                ) : (
                  <div className="w-14 h-14 rounded-2xl bg-slate-900 text-amber-400 flex items-center justify-center shrink-0 font-bold text-lg">
                    {briefLawyer.name?.charAt(0) || 'A'}
                  </div>
                )}
                <div>
                  <h4 className="text-base font-bold text-slate-900">{briefLawyer.name}</h4>
                  <p className="font-mono text-slate-500">
                    Bar Enrolment: {briefLawyer.barEnrolmentNumber} (Enrolled {briefLawyer.barEnrolmentYear})
                  </p>
                </div>
              </div>
              {briefLawyer.specialization && (
                <div className="bg-indigo-50 border border-indigo-200 rounded-lg p-2.5 text-indigo-900">
                  <span className="font-semibold block text-[11px] uppercase text-indigo-700">Specification</span>
                  {briefLawyer.specialization}
                </div>
              )}
              <div className="grid grid-cols-2 gap-2 bg-slate-50 p-3 rounded-lg border border-slate-200">
                <div>
                  <span className="text-slate-500 block">State Bar Council</span>
                  <span className="font-semibold text-slate-800">{briefLawyer.stateBarCouncil}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">City & Availability</span>
                  <span className="font-semibold text-slate-800">
                    {briefLawyer.city} • {briefLawyer.availabilityStatus}
                  </span>
                </div>
              </div>
              <div>
                <span className="font-semibold text-slate-700 block mb-1">Practice Areas</span>
                <div className="flex flex-wrap gap-1">
                  {briefLawyer.practiceCategories.map((c) => (
                    <span key={c} className="bg-slate-100 border border-slate-200 px-2 py-0.5 rounded-full">
                      {c}
                    </span>
                  ))}
                </div>
              </div>
              <div>
                <span className="font-semibold text-slate-700 block mb-1">Courts Practicing</span>
                <p className="text-slate-600">
                  {briefLawyer.courtsPracticing?.length
                    ? briefLawyer.courtsPracticing.join(', ')
                    : 'District, Sessions & High Court'}
                </p>
              </div>
              <div>
                <span className="font-semibold text-slate-700 block mb-1">Languages Spoken</span>
                <p className="text-slate-600">{briefLawyer.languages.join(', ')}</p>
              </div>
              <div className="pt-2 flex gap-2">
                <button
                  onClick={() => {
                    const l = briefLawyer;
                    setBriefLawyer(null);
                    setConsultLawyer(l);
                  }}
                  className="flex-1 bg-indigo-700 hover:bg-indigo-800 text-white py-2 rounded-lg font-semibold flex items-center justify-center gap-1.5"
                >
                  <Video className="w-3.5 h-3.5" /> Book Online Consultation
                </button>
                {onSelectLawyer && (
                  <button
                    onClick={() => {
                      const l = briefLawyer;
                      setBriefLawyer(null);
                      onSelectLawyer(l);
                    }}
                    className="flex-1 bg-slate-900 hover:bg-slate-800 text-white py-2 rounded-lg font-semibold"
                  >
                    Select for Case
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {consultLawyer && (
        <ConsultationModal
          lawyer={consultLawyer}
          cases={cases}
          onClose={() => setConsultLawyer(null)}
          onBooked={() => {
            setConsultLawyer(null);
            onConsultationBooked?.();
          }}
        />
      )}
    </div>
  );
}
