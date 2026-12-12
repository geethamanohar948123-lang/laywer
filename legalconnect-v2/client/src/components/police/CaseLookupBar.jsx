import React, { useState } from 'react';
import { Search } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function CaseLookupBar({ onSearch }) {
  const { t } = useAuth();
  const [query, setQuery] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    onSearch(query);
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-slate-200 p-4 flex gap-2">
      <input
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={t.police.lookupPlaceholder}
        className="flex-1 border border-slate-300 rounded-lg px-3 py-2 text-xs"
      />
      <button
        type="submit"
        className="bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold px-4 py-2 rounded-lg flex items-center gap-1.5"
      >
        <Search className="w-3.5 h-3.5" /> {t.police.lookup}
      </button>
    </form>
  );
}
