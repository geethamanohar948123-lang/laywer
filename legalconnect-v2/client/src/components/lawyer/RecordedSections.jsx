import React, { useState } from 'react';
import { BookOpen, Plus, Trash2 } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';

export default function RecordedSections({ caseId, sections = [], isActiveLawyer, onRefresh }) {
  const { t } = useAuth();
  const [form, setForm] = useState({
    act: 'Bharatiya Nyaya Sanhita, 2023',
    shortCode: 'BNS',
    section: '',
    title: '',
    advocateNotes: '',
  });

  const handleAdd = async (e) => {
    e.preventDefault();
    await api.post(`/lawyer/cases/${caseId}/sections`, { ...form, source: 'MANUAL' });
    setForm({ ...form, section: '', title: '', advocateNotes: '' });
    onRefresh();
  };

  const handleDelete = async (id) => {
    await api.delete(`/lawyer/cases/${caseId}/sections/${id}`);
    onRefresh();
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-4">
      <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
        <BookOpen className="w-4 h-4 text-slate-600" />
        {t.lawyer.recordedSections}
      </h4>

      {sections.length === 0 ? (
        <p className="text-xs text-slate-500">No sections recorded yet. Pin from AI RAG or add manually.</p>
      ) : (
        <div className="space-y-2">
          {sections.map((sec) => (
            <div
              key={sec._id}
              className="border border-slate-200 rounded-lg p-3 flex items-start justify-between gap-2"
            >
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono font-bold text-slate-900">
                    {sec.shortCode} {sec.section}
                  </span>
                  <span className="text-xs font-semibold text-slate-700">{sec.title}</span>
                  <span className="text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded">
                    {sec.source}
                  </span>
                </div>
                {sec.advocateNotes && <p className="text-xs text-slate-600">{sec.advocateNotes}</p>}
              </div>
              {isActiveLawyer && (
                <button
                  onClick={() => handleDelete(sec._id)}
                  className="text-slate-400 hover:text-red-600 p-1"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {isActiveLawyer && (
        <form onSubmit={handleAdd} className="border-t border-slate-100 pt-3 grid grid-cols-1 sm:grid-cols-4 gap-2">
          <input
            required
            placeholder="Short Code (BNS / IPC / IT_ACT)"
            value={form.shortCode}
            onChange={(e) => setForm({ ...form, shortCode: e.target.value })}
            className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
          />
          <input
            required
            placeholder="Section (e.g. Section 318)"
            value={form.section}
            onChange={(e) => setForm({ ...form, section: e.target.value })}
            className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
          />
          <input
            required
            placeholder="Title / Precedent"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
          />
          <button
            type="submit"
            className="bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg px-3 py-1.5 flex items-center justify-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" /> {t.lawyer.addSection}
          </button>
        </form>
      )}
    </div>
  );
}
