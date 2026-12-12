import React, { useRef, useState } from 'react';
import { Lock, Plus, Trash2, Mic, MicOff } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';

export default function PrivateNotebook({ caseId, notes = [], onRefresh }) {
  const { language, t } = useAuth();
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [listening, setListening] = useState(false);
  const [voiceError, setVoiceError] = useState('');
  const recognitionRef = useRef(null);

  const handleToggleVoice = () => {
    setVoiceError('');
    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setVoiceError('Voice dictation is not supported in this browser. Please use Chrome or Edge.');
      return;
    }

    const recognition = new SpeechRecognition();
    const localeMap = { en: 'en-IN', kn: 'kn-IN', hi: 'hi-IN', te: 'te-IN' };
    recognition.lang = localeMap[language] || 'en-IN';
    recognition.continuous = true;
    recognition.interimResults = false;

    recognition.onresult = (event) => {
      let transcript = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) {
          transcript += event.results[i][0].transcript + ' ';
        }
      }
      if (transcript.trim()) {
        setContent((prev) => (prev ? `${prev.trim()} ${transcript.trim()}` : transcript.trim()));
      }
    };

    recognition.onerror = (e) => {
      setVoiceError(`Microphone error: ${e.error}`);
      setListening(false);
    };

    recognition.onend = () => {
      setListening(false);
    };

    recognitionRef.current = recognition;
    recognition.start();
    setListening(true);
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
    }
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
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
          <Lock className="w-4 h-4 text-amber-600" />
          {t.lawyer.privateNotebook}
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
          rows={3}
          placeholder="Type or dictate private strategy, client briefing notes, or cross-examination points..."
          value={content}
          onChange={(e) => setContent(e.target.value)}
          className="w-full border border-slate-300 rounded-lg px-3 py-1.5 text-xs"
        />
        {voiceError && (
          <p className="text-[11px] text-red-600">{voiceError}</p>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="submit"
            className="bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold px-3.5 py-1.5 rounded-lg flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" /> {t.lawyer.saveNote}
          </button>
          <button
            type="button"
            onClick={handleToggleVoice}
            className={`text-xs font-semibold px-3.5 py-1.5 rounded-lg flex items-center gap-1.5 border transition ${
              listening
                ? 'bg-red-600 text-white border-red-600 animate-pulse'
                : 'bg-amber-50 text-amber-900 border-amber-300 hover:bg-amber-100'
            }`}
          >
            {listening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
            {listening ? t.lawyer.stopVoice : t.lawyer.dictateVoice}
          </button>
        </div>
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
