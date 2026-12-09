import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Scale, Lock, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { login, register, switchDemoRole, sessionAlert } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('client@legalconnect.in');
  const [password, setPassword] = useState('Demo@1234');
  const [name, setName] = useState('');
  const [role, setRole] = useState('Client');
  const [city, setCity] = useState('Bengaluru');
  const [barEnrolmentNumber, setBarEnrolmentNumber] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const routeByRole = (r) => {
    if (r === 'Client') navigate('/client');
    else if (r === 'Lawyer') navigate('/lawyer');
    else if (r === 'Police_IO') navigate('/police');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user =
        mode === 'login'
          ? await login(email, password)
          : await register({ name, email, password, role, city, barEnrolmentNumber });
      routeByRole(user.role);
    } catch (err) {
      setError(err.response?.data?.error || err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleQuickDemo = async (personaEmail) => {
    setError('');
    setLoading(true);
    try {
      const user = await switchDemoRole(personaEmail);
      routeByRole(user.role);
    } catch (err) {
      setError(err.response?.data?.error || err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[75vh] flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl border border-slate-200 max-w-md w-full p-6 space-y-5">
        <div className="text-center space-y-1">
          <div className="inline-flex p-3 bg-slate-900 rounded-xl text-amber-400 mb-1">
            <Scale className="w-7 h-7" />
          </div>
          <h2 className="text-xl font-bold text-slate-900">Sign in to LegalConnect v2.0</h2>
          <p className="text-xs text-slate-500">
            Role-based access for Clients, Advocates, and Investigation Officers
          </p>
        </div>

        <div className="flex rounded-lg bg-slate-100 p-1 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setMode('login')}
            className={`flex-1 py-1.5 rounded-md transition ${
              mode === 'login' ? 'bg-white shadow text-slate-900' : 'text-slate-500'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setEmail('');
              setPassword('');
            }}
            className={`flex-1 py-1.5 rounded-md transition ${
              mode === 'register' ? 'bg-white shadow text-slate-900' : 'text-slate-500'
            }`}
          >
            Create Account
          </button>
        </div>

        {(sessionAlert || error) && (
          <div className="bg-red-50 border border-red-200 text-red-700 text-xs p-3 rounded-lg">
            {error || sessionAlert}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          {mode === 'register' && (
            <>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Full Name *</label>
                <input
                  required
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Priya Verma"
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Role</label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs"
                  >
                    <option value="Client">Client</option>
                    <option value="Lawyer">Advocate</option>
                    <option value="Police_IO">Police IO</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">City</label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs"
                  />
                </div>
              </div>
              {role === 'Lawyer' && (
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Bar Enrolment Number (Optional)
                  </label>
                  <input
                    type="text"
                    value={barEnrolmentNumber}
                    onChange={(e) => setBarEnrolmentNumber(e.target.value)}
                    placeholder="e.g. KAR/1024/2021"
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs"
                  />
                </div>
              )}
            </>
          )}
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Email</label>
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Password</label>
            <input
              required
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold py-2.5 rounded-lg flex items-center justify-center gap-1.5"
          >
            {mode === 'login' ? <Lock className="w-3.5 h-3.5" /> : <UserPlus className="w-3.5 h-3.5" />}
            {loading ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Account'}
          </button>
        </form>

        <div className="border-t border-slate-200 pt-4 space-y-2">
          <p className="text-[11px] font-semibold text-slate-500 uppercase text-center">
            Instant Demo Personas (Password: Demo@1234)
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => handleQuickDemo('client@legalconnect.in')}
              className="border border-slate-300 hover:bg-slate-50 text-xs py-2 rounded-lg font-medium"
            >
              Client (Aarav)
            </button>
            <button
              onClick={() => handleQuickDemo('advocate.a@legalconnect.in')}
              className="border border-slate-300 hover:bg-slate-50 text-xs py-2 rounded-lg font-medium"
            >
              Advocate A (Meera)
            </button>
            <button
              onClick={() => handleQuickDemo('advocate.b@legalconnect.in')}
              className="border border-slate-300 hover:bg-slate-50 text-xs py-2 rounded-lg font-medium"
            >
              Advocate B (Rohan)
            </button>
            <button
              onClick={() => handleQuickDemo('io.police@legalconnect.in')}
              className="border border-slate-300 hover:bg-slate-50 text-xs py-2 rounded-lg font-medium"
            >
              Police IO (Rajesh)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
