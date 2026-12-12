import React, { useEffect, useState } from 'react';
import { UserCircle, Camera, RotateCcw, Save, CheckCircle2 } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';

export default function AdvocateProfile({ onUpdated }) {
  const { t } = useAuth();
  const [userInfo, setUserInfo] = useState(null);
  const [form, setForm] = useState({
    profilePic: '',
    specialization: '',
    practiceCategories: '',
    courtsPracticing: '',
    languages: '',
    city: 'Bengaluru',
    availabilityStatus: 'AVAILABLE',
    barEnrolmentNumber: '',
    barEnrolmentYear: new Date().getFullYear(),
    stateBarCouncil: 'Karnataka State Bar Council',
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/lawyer/profile')
      .then(({ data }) => {
        setUserInfo(data.user);
        const p = data.profile;
        setForm({
          profilePic: p.profilePic || '',
          specialization: p.specialization || '',
          practiceCategories: (p.practiceCategories || []).join(', '),
          courtsPracticing: (p.courtsPracticing || []).join(', '),
          languages: (p.languages || []).join(', '),
          city: p.city || 'Bengaluru',
          availabilityStatus: p.availabilityStatus || 'AVAILABLE',
          barEnrolmentNumber: p.barEnrolmentNumber || '',
          barEnrolmentYear: p.barEnrolmentYear || new Date().getFullYear(),
          stateBarCouncil: p.stateBarCouncil || 'Karnataka State Bar Council',
        });
      })
      .finally(() => setLoading(false));
  }, []);

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1.5 * 1024 * 1024) {
      setError('Please choose an image smaller than 1.5 MB.');
      return;
    }
    setError('');
    const reader = new FileReader();
    reader.onload = () => {
      setForm((prev) => ({ ...prev, profilePic: String(reader.result || '') }));
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMsg('');
    setError('');
    try {
      await api.put('/lawyer/profile', {
        profilePic: form.profilePic,
        specialization: form.specialization,
        practiceCategories: form.practiceCategories
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        courtsPracticing: form.courtsPracticing
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        languages: form.languages
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        city: form.city,
        availabilityStatus: form.availabilityStatus,
        barEnrolmentNumber: form.barEnrolmentNumber,
        barEnrolmentYear: Number(form.barEnrolmentYear),
        stateBarCouncil: form.stateBarCouncil,
      });
      setMsg('Profile updated! Clients can now see your updated photo and specification.');
      onUpdated?.();
    } catch (err) {
      setError(err.response?.data?.error || err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="bg-white rounded-2xl border border-slate-200 p-6 text-xs text-slate-500">Loading Advocate Profile...</div>;
  }

  return (
    <form onSubmit={handleSave} className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <h3 className="text-base font-bold text-slate-900">{t.lawyer.profileTitle}</h3>
          <p className="text-xs text-slate-500">
            BCI Rule 36 Compliant: Factual profile details visible to Clients in the Advocate Directory.
          </p>
        </div>
        {userInfo && (
          <div className="text-right text-xs">
            <div className="font-bold text-slate-900">{userInfo.name}</div>
            <div className="text-slate-500">{userInfo.email}</div>
          </div>
        )}
      </div>

      {error && <div className="bg-red-50 border border-red-200 text-red-700 text-xs p-3 rounded-lg">{error}</div>}
      {msg && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs p-3 rounded-lg flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
          {msg}
        </div>
      )}

      {/* Profile Picture Editor */}
      <div className="flex flex-wrap items-center gap-5 bg-slate-50 border border-slate-200 rounded-xl p-4">
        {form.profilePic ? (
          <img
            src={form.profilePic}
            alt="Advocate Profile"
            className="w-20 h-20 rounded-2xl object-cover border-2 border-slate-900 shadow"
          />
        ) : (
          <div className="w-20 h-20 rounded-2xl bg-slate-900 text-amber-400 flex items-center justify-center border border-slate-800 shadow">
            <UserCircle className="w-11 h-11" />
          </div>
        )}

        <div className="space-y-2">
          <div className="text-xs font-bold text-slate-800">Profile Picture</div>
          <div className="flex flex-wrap gap-2">
            <label className="bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold px-3.5 py-2 rounded-lg cursor-pointer inline-flex items-center gap-1.5">
              <Camera className="w-3.5 h-3.5" />
              {t.lawyer.uploadPhoto}
              <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
            </label>
            {form.profilePic && (
              <button
                type="button"
                onClick={() => setForm({ ...form, profilePic: '' })}
                className="bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 text-xs font-semibold px-3 py-2 rounded-lg inline-flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" /> {t.lawyer.resetPhoto}
              </button>
            )}
          </div>
          <p className="text-[11px] text-slate-500">PNG or JPG up to 1.5 MB.</p>
        </div>
      </div>

      {/* Specification & Practice Details */}
      <div>
        <label className="block text-xs font-semibold text-slate-700 mb-1">
          Advocate Specification / Area of Focus *
        </label>
        <input
          type="text"
          value={form.specialization}
          onChange={(e) => setForm({ ...form, specialization: e.target.value })}
          placeholder="e.g. Cyber Crime, Digital Forensics (BSA Sec 63) & High Court Criminal Writs"
          className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            Practice Categories (comma-separated)
          </label>
          <input
            type="text"
            value={form.practiceCategories}
            onChange={(e) => setForm({ ...form, practiceCategories: e.target.value })}
            placeholder="Cyber Crime, Criminal Defense, Economic Offences"
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            Languages Spoken (comma-separated)
          </label>
          <input
            type="text"
            value={form.languages}
            onChange={(e) => setForm({ ...form, languages: e.target.value })}
            placeholder="English, Kannada, Hindi, Telugu"
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Bar Enrolment Number</label>
          <input
            type="text"
            value={form.barEnrolmentNumber}
            onChange={(e) => setForm({ ...form, barEnrolmentNumber: e.target.value })}
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Enrolment Year</label>
          <input
            type="number"
            value={form.barEnrolmentYear}
            onChange={(e) => setForm({ ...form, barEnrolmentYear: e.target.value })}
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Availability</label>
          <select
            value={form.availabilityStatus}
            onChange={(e) => setForm({ ...form, availabilityStatus: e.target.value })}
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs"
          >
            <option value="AVAILABLE">AVAILABLE</option>
            <option value="LIMITED">LIMITED</option>
            <option value="UNAVAILABLE">UNAVAILABLE</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">City</label>
          <input
            type="text"
            value={form.city}
            onChange={(e) => setForm({ ...form, city: e.target.value })}
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            Courts Practicing (comma-separated)
          </label>
          <input
            type="text"
            value={form.courtsPracticing}
            onChange={(e) => setForm({ ...form, courtsPracticing: e.target.value })}
            placeholder="High Court of Karnataka, City Civil & Sessions Court"
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs"
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={saving}
        className="bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold px-5 py-2.5 rounded-lg inline-flex items-center gap-1.5"
      >
        <Save className="w-4 h-4" />
        {saving ? '...' : t.lawyer.saveProfile}
      </button>
    </form>
  );
}
