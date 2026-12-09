import React, { useState } from 'react';
import { Lock, Plus, Trash2 } from 'lucide-react';
import api from '../../services/api';

export default function PrivateNotebook({ caseId, notes = [], onRefresh }) {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');

  const handleAdd = async (e) => {
    e.preventDefault();
    await api.post(`/lawyer/cases/${caseId}/notes`, { title, content });
    setTitle('');
    setContent('');
    onRefresh();
  };

  const handleDelete = async (noteId) => {
    await api.delete(`/lawyer/cases/${caseId}/notes/${noteId}`);
    onRefresh();
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-4">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
          <Lock className="w-4 h-4 text-amber-600" />
          Private Advocate Notebook
        </h4>
        <span className="text-[11px] bg-slate-900 text-amber-300 px-2 py-0.5 rounded-full font-medium">
          Strictly Isolated (Never Leaked on NOC Transfer)
        </span>
      </div>

      <form onSubmit={handleAdd} className="space-y-2">
        <input
          required
          placeholder="Note title..."
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="w-full border border-slate-300 rounded-lg px-3 py-1.5 text-xs"
        />
        <textarea
          required
          rows={2}
          placeholder="Private strategy, client briefing notes, or cross-examination points..."
          value={content}
          onChange={(e) => setContent(e.target.value)}
          className="w-full border border-slate-300 rounded-lg px-3 py-1.5 text-xs"
        />
        <button
          type="submit"
          className="bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold px-3.5 py-1.5 rounded-lg flex items-center gap-1"
        >
          <Plus className="w-3.5 h-3.5" /> Save Private Note
        </button>
      </form>

      <div className="space-y-2">
        {notes.map((n) => (
          <div key={n._id} className="bg-amber-50/40 border border-amber-200 rounded-lg p-3 flex justify-between gap-2">
            <div>
              <div className="text-xs font-bold text-slate-900">{n.title}</div>
              <p className="text-xs text-slate-700 mt-0.5">{n.content}</p>
            </div>
            <button onClick={() => handleDelete(n._id)} className="text-slate-400 hover:text-red-600">
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
