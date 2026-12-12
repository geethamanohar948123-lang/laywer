import React, { useState } from 'react';
import { MessageSquare, X, Send, Bot } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';

export default function SupportChatbot({ activeCaseId = null }) {
  const { t } = useAuth();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState([
    {
      sender: 'bot',
      text: 'Hello! I am the Vakilsab Client Support Assistant. Ask me about booking an online consultation, case status, BNS vs. IPC rules, FIR uploads, or NOC transfers.',
    },
  ]);

  const handleSend = async (e) => {
    e.preventDefault();
    const text = input.trim();
    if (!text || loading) return;

    setMessages((prev) => [...prev, { sender: 'user', text }]);
    setInput('');
    setLoading(true);
    try {
      const { data } = await api.post('/client/support-chat', {
        message: text,
        caseId: activeCaseId,
      });
      setMessages((prev) => [...prev, { sender: 'bot', text: data.reply }]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { sender: 'bot', text: 'Unable to reach support right now. Please try again.' },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed bottom-5 right-5 z-40">
      {!open ? (
        <button
          onClick={() => setOpen(true)}
          className="bg-slate-900 hover:bg-slate-800 text-white px-4 py-3 rounded-full shadow-xl border border-amber-400/40 flex items-center gap-2 text-xs font-semibold transition"
        >
          <MessageSquare className="w-4 h-4 text-amber-400" />
          {t.client.chatbotBtn}
        </button>
      ) : (
        <div className="bg-white w-80 sm:w-96 rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col">
          <div className="bg-slate-900 text-white px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bot className="w-4 h-4 text-amber-400" />
              <div>
                <div className="text-xs font-bold">{t.client.chatbotTitle}</div>
                <div className="text-[10px] text-slate-400">{t.client.chatbotSub}</div>
              </div>
            </div>
            <button onClick={() => setOpen(false)} className="text-slate-400 hover:text-white">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-3 h-72 overflow-y-auto space-y-2.5 bg-slate-50">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`flex ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-xl px-3 py-2 text-xs leading-relaxed ${
                    m.sender === 'user'
                      ? 'bg-slate-900 text-white'
                      : 'bg-white border border-slate-200 text-slate-800'
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))}
            {loading && <div className="text-[11px] text-slate-400">Typing...</div>}
          </div>

          <form onSubmit={handleSend} className="p-2.5 border-t border-slate-200 bg-white flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t.client.chatbotPlaceholder}
              className="flex-1 border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
            />
            <button
              type="submit"
              disabled={loading}
              className="bg-slate-900 hover:bg-slate-800 text-white px-3 py-1.5 rounded-lg"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
