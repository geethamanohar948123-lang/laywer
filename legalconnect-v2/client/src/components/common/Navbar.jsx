import React from 'react';
import { Scale, LogOut, Globe, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function Navbar() {
  const { user, language, changeLanguage, logout, t } = useAuth();

  return (
    <header className="bg-gradient-to-r from-slate-950 via-slate-900 to-indigo-950 text-white border-b border-slate-800/80 shadow-lg sticky top-0 z-30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="p-2.5 bg-gradient-to-br from-amber-400/25 to-amber-600/10 rounded-xl border border-amber-400/40 shadow-inner">
            <Scale className="w-6 h-6 text-amber-400" />
          </div>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-xl font-bold tracking-tight font-serif-legal text-white">{t.appTitle}</h1>
              <span className="text-[10px] font-semibold uppercase tracking-wider bg-emerald-500/15 text-emerald-300 px-2.5 py-0.5 rounded-full border border-emerald-400/30 flex items-center gap-1">
                <ShieldCheck className="w-3 h-3" /> India Compliance
              </span>
            </div>
            <p className="text-xs text-slate-300/80">{t.appSubtitle}</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 bg-slate-800 px-2.5 py-1.5 rounded-lg border border-slate-700">
            <Globe className="w-4 h-4 text-slate-400" />
            <select
              value={language}
              onChange={(e) => changeLanguage(e.target.value)}
              className="bg-transparent text-xs font-medium text-slate-200 focus:outline-none cursor-pointer"
              aria-label={t.nav.language}
            >
              <option value="en" className="bg-slate-900">English</option>
              <option value="kn" className="bg-slate-900">ಕನ್ನಡ (Kannada)</option>
              <option value="hi" className="bg-slate-900">हिन्दी (Hindi)</option>
              <option value="te" className="bg-slate-900">తెలుగు (Telugu)</option>
            </select>
          </div>

          {user && (
            <div className="flex items-center gap-3">
              <div className="text-right hidden sm:block">
                <div className="text-xs font-semibold text-white">{user.name}</div>
                <div className="text-[11px] text-amber-400 font-mono">{user.role}</div>
              </div>
              <button
                onClick={logout}
                className="flex items-center gap-1.5 text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 px-3 py-1.5 rounded-lg border border-slate-700 transition"
              >
                <LogOut className="w-3.5 h-3.5" />
                {t.nav.logout}
              </button>
            </div>
          )}
        </div>
      </div>
      <div className="bg-slate-950/70 border-t border-slate-800/80 px-4 py-1.5 text-center text-[11px] text-slate-400">
        {t.disclaimer}
      </div>
    </header>
  );
}
