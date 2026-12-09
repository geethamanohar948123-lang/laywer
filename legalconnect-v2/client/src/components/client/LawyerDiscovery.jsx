import React, { useEffect, useState } from 'react';
import { Search, Scale, CheckCircle2, Info } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';

export default function LawyerDiscovery({ selectedLawyerId, onSelectLawyer }) {
  const { t } = useAuth();
  const [lawyers, setLawyers] = useState([]);
  const [notice, setNotice] = useState('');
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
            <Search className="w-3.5 h-3.5" /> Filter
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
                    <div>
                      <h4 className="text-sm font-bold text-slate-900">{lawyer.name}</h4>
                      <p className="text-[11px] font-mono text-slate-500">
                        {lawyer.barEnrolmentNumber} • Enrolled {lawyer.barEnrolmentYear}
                      </p>
                    </div>
                    <Scale className="w-4 h-4 text-slate-400 shrink-0" />
                  </div>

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

                {onSelectLawyer && (
                  <button
                    onClick={() => onSelectLawyer(lawyer)}
                    className={`mt-4 w-full py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition ${
                      isSelected
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-900 hover:bg-slate-800 text-white'
                    }`}
                  >
                    {isSelected && <CheckCircle2 className="w-3.5 h-3.5" />}
                    {isSelected ? 'Selected Advocate' : 'Select Advocate'}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
