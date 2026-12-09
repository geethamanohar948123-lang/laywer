import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Users, Briefcase, Shield, UserCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const PERSONAS = [
  { key: 'client', email: 'client@legalconnect.in', route: '/client', icon: Users, role: 'Client' },
  { key: 'lawyerA', email: 'advocate.a@legalconnect.in', route: '/lawyer', icon: Briefcase, role: 'Lawyer' },
  { key: 'lawyerB', email: 'advocate.b@legalconnect.in', route: '/lawyer', icon: UserCheck, role: 'Lawyer' },
  { key: 'policeIo', email: 'io.police@legalconnect.in', route: '/police', icon: Shield, role: 'Police_IO' },
];

export default function RoleSwitcherBanner() {
  const { user, switchDemoRole, t } = useAuth();
  const navigate = useNavigate();

  const handleSwitch = async (persona) => {
    try {
      await switchDemoRole(persona.email);
      navigate(persona.route);
    } catch (err) {
      console.error('Demo switch failed:', err);
    }
  };

  return (
    <div className="bg-amber-50 border-b border-amber-200 px-4 py-2">
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold text-amber-900 uppercase tracking-wider">
          {t.roleSwitcher.label}:
        </span>
        <div className="flex flex-wrap items-center gap-2">
          {PERSONAS.map((p) => {
            const Icon = p.icon;
            const active = user?.email === p.email;
            return (
              <button
                key={p.key}
                onClick={() => handleSwitch(p)}
                className={`flex items-center gap-1.5 text-xs px-3 py-1 rounded-full border font-medium transition ${
                  active
                    ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                    : 'bg-white text-slate-700 border-amber-300 hover:bg-amber-100'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {t.roleSwitcher[p.key]}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
