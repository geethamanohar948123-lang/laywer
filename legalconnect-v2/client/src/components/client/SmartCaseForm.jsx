import React, { useEffect, useState } from 'react';
import { Sparkles, Lock, CheckSquare, Send } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';

export default function SmartCaseForm({ selectedLawyer, onCaseCreated }) {
  const { t, language } = useAuth();
  const [lawyers, setLawyers] = useState([]);
  const [chosenLawyerId, setChosenLawyerId] = useState(selectedLawyer?.lawyerId || '');
  const [form, setForm] = useState({
    title: '',
    category: 'Cyber Crime',
    city: 'Bengaluru',
    incidentDate: '2025-01-15',
    firNumber: '',
    policeStation: '',
    rawNarrative: '',
  });
  const [preview, setPreview] = useState(null);
  const [confirmed, setConfirmed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const isSpecialistMatch = (lawyer, cat) => {
    const c = String(cat || '').toLowerCase();
    const inCats = (lawyer.practiceCategories || []).some((p) => p.toLowerCase().includes(c) || c.includes(p.toLowerCase()));
    const inSpec = String(lawyer.specialization || '').toLowerCase().includes(c);
    return inCats || inSpec;
  };

  const matchingLawyers = lawyers.filter((l) => isSpecialistMatch(l, form.category));
  const otherLawyers = lawyers.filter((l) => !isSpecialistMatch(l, form.category));

  useEffect(() => {
    api.get('/client/lawyers').then(({ data }) => {
      const list = data.lawyers || [];
      setLawyers(list);
      if (!selectedLawyer?.lawyerId && !chosenLawyerId && list.length > 0) {
        const match = list.find((l) => isSpecialistMatch(l, form.category));
        setChosenLawyerId((match || list[0]).lawyerId);
      }
    }).catch(() => {});
  }, []);

  useEffect(() => {
    if (!selectedLawyer?.lawyerId && lawyers.length > 0) {
      const match = lawyers.find((l) => isSpecialistMatch(l, form.category));
      if (match) setChosenLawyerId(match.lawyerId);
    }
  }, [form.category, lawyers]);

  useEffect(() => {
    if (selectedLawyer?.lawyerId) {
      setChosenLawyerId(selectedLawyer.lawyerId);
    }
  }, [selectedLawyer]);

  const regimeLabel =
    form.incidentDate >= '2024-07-01'
      ? 'BNS / BNSS / BSA 2023 (Incident >= 2024-07-01)'
      : 'Legacy IPC / CrPC / Indian Evidence Act (Incident < 2024-07-01)';

  const handlePreviewFacts = async () => {
    setError('');
    if (!form.rawNarrative.trim()) {
      setError('Please enter your original narrative first.');
      return;
    }
    setLoading(true);
    try {
      const { data } = await api.post('/client/cases/preview-facts', {
        rawNarrative: form.rawNarrative,
        incidentDate: form.incidentDate,
        city: form.city,
        category: form.category,
      });
      setPreview(data);
      setConfirmed(false);
    } catch (err) {
      setError(err.response?.data?.error || err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!confirmed && preview) {
      setError('Please confirm the AI-structured facts before submitting.');
      return;
    }
    setLoading(true);
    try {
      const { data } = await api.post('/client/cases', {
        ...form,
        rawNarrativeLanguage: language,
        selectedLawyerId: chosenLawyerId || null,
        structuredFacts: preview
          ? { ...preview.structuredFacts, confirmedByClient: confirmed }
          : { summary: form.rawNarrative.slice(0, 180), confirmedByClient: true },
      });
      setForm({
        title: '',
        category: 'Cyber Crime',
        city: 'Bengaluru',
        incidentDate: '2025-01-15',
        firNumber: '',
        policeStation: '',
        rawNarrative: '',
      });
      setPreview(null);
      setConfirmed(false);
      onCaseCreated?.(data.case);
    } catch (err) {
      setError(err.response?.data?.error || err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div>
          <h3 className="text-base font-bold text-slate-900">{t.client.submitCase}</h3>
          <p className="text-xs text-slate-500">
            Select an Advocate below to send an intake request (48h SLA), or save as Draft.
          </p>
        </div>
        <span className="text-[11px] font-mono bg-indigo-50 text-indigo-700 px-2.5 py-1 rounded-full border border-indigo-200">
          {regimeLabel}
        </span>
      </div>

      <div>
        <label className="block text-xs font-medium text-slate-700 mb-1">
          Send Request to Advocate (Specialists for {form.category} Prioritized • BCI Rule 36 Neutral)
        </label>
        <select
          value={chosenLawyerId}
          onChange={(e) => setChosenLawyerId(e.target.value)}
          className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs bg-white"
        >
          <option value="">Save as Draft (No Advocate Assigned Yet)</option>
          {matchingLawyers.length > 0 && (
            <optgroup label={`Matching ${form.category} Specialists`}>
              {matchingLawyers.map((l) => (
                <option key={l.lawyerId} value={l.lawyerId}>
                  ★ {l.name} — {l.specialization || l.practiceCategories.join(', ')} ({l.city})
                </option>
              ))}
            </optgroup>
          )}
          {otherLawyers.length > 0 && (
            <optgroup label="Other Registered Advocates">
              {otherLawyers.map((l) => (
                <option key={l.lawyerId} value={l.lawyerId}>
                  {l.name} — {l.barEnrolmentNumber} ({l.city} • Enrolled {l.barEnrolmentYear})
                </option>
              ))}
            </optgroup>
          )}
        </select>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-xs p-3 rounded-lg">{error}</div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">{t.client.caseTitle}</label>
          <input
            required
            type="text"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="e.g. Unauthorized UPI Transfer Fraud"
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">{t.client.category}</label>
          <select
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value })}
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs"
          >
            <option value="Cyber Crime">Cyber Crime</option>
            <option value="Criminal Defense">Criminal Defense</option>
            <option value="Economic Offences">Economic Offences</option>
            <option value="Matrimonial & Family">Matrimonial & Family</option>
            <option value="Property & Civil">Property & Civil</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">{t.client.incidentDate}</label>
          <input
            required
            type="date"
            value={form.incidentDate}
            onChange={(e) => setForm({ ...form, incidentDate: e.target.value })}
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">{t.login.city}</label>
          <input
            type="text"
            value={form.city}
            onChange={(e) => setForm({ ...form, city: e.target.value })}
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">{t.client.firNumber}</label>
          <input
            type="text"
            value={form.firNumber}
            onChange={(e) => setForm({ ...form, firNumber: e.target.value })}
            placeholder="If already registered"
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">{t.client.policeStation}</label>
          <input
            type="text"
            value={form.policeStation}
            onChange={(e) => setForm({ ...form, policeStation: e.target.value })}
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs"
          />
        </div>
      </div>

      <div>
        <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 mb-1">
          <Lock className="w-3.5 h-3.5 text-amber-600" />
          {t.client.rawNarrativeLabel} *
        </label>
        <textarea
          required
          rows={4}
          value={form.rawNarrative}
          onChange={(e) => setForm({ ...form, rawNarrative: e.target.value })}
          placeholder="Describe what happened in your own words (English, Kannada, or Hindi). This original statement is preserved immutably."
          className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs"
        />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={handlePreviewFacts}
          disabled={loading}
          className="bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5"
        >
          <Sparkles className="w-4 h-4" />
          {t.client.previewFacts}
        </button>

        <button
          type="submit"
          disabled={loading}
          className="bg-slate-900 hover:bg-slate-800 text-white px-5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5"
        >
          <Send className="w-3.5 h-3.5" />
          {t.client.confirmFacts}
        </button>
      </div>

      {preview && (
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold text-slate-800">AI-Organized Structured Facts Preview</h4>
            <span className="text-[11px] font-mono text-indigo-700">{preview.applicableRegime}</span>
          </div>
          <p className="text-xs text-slate-700">{preview.structuredFacts.summary}</p>
          <ul className="list-disc list-inside text-xs text-slate-600 space-y-0.5">
            {preview.structuredFacts.timeline.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
          <label className="flex items-center gap-2 pt-2 text-xs font-medium text-slate-800 cursor-pointer">
            <input
              type="checkbox"
              checked={confirmed}
              onChange={(e) => setConfirmed(e.target.checked)}
              className="rounded border-slate-300"
            />
            <CheckSquare className="w-3.5 h-3.5 text-emerald-600" />
            I confirm these structured facts accurately reflect my immutable narrative.
          </label>
        </div>
      )}
    </form>
  );
}
