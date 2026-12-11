import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Scale, Lock, UserPlus, KeyRound, CheckCircle2, ShieldCheck, Sparkles, Globe, FileCheck2 } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { login, register, sessionAlert } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState('login'); // 'login' | 'register' | 'forgot'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState('Client');
  const [city, setCity] = useState('Bengaluru');
  const [barEnrolmentNumber, setBarEnrolmentNumber] = useState('');

  // Forgot password state
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [devOtpHint, setDevOtpHint] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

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
    setSuccessMsg('');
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

  const handleSendOtp = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setDevOtpHint('');
    setLoading(true);
    try {
      const { data } = await api.post('/auth/forgot-password', { email });
      setOtpSent(true);
      setSuccessMsg(data.message);
      if (data.devOtp) setDevOtpHint(data.devOtp);
    } catch (err) {
      setError(err.response?.data?.error || err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    if (newPassword !== confirmPassword) {
      setError('New password and confirm password do not match.');
      return;
    }
    setLoading(true);
    try {
      const { data } = await api.post('/auth/reset-password', {
        email,
        otp,
        newPassword,
        confirmPassword,
      });
      setSuccessMsg(data.message);
      setOtpSent(false);
      setOtp('');
      setNewPassword('');
      setConfirmPassword('');
      setDevOtpHint('');
      setMode('login');
    } catch (err) {
      setError(err.response?.data?.error || err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[82vh] flex items-center justify-center p-4 sm:p-6">
      <div className="max-w-5xl w-full grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left Hero Showcase */}
        <div className="lg:col-span-6 bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 text-white rounded-3xl p-7 sm:p-9 shadow-2xl border border-slate-800 flex flex-col justify-between">
          <div className="space-y-5">
            <div className="inline-flex items-center gap-2 bg-amber-500/15 border border-amber-400/30 text-amber-300 text-xs font-semibold px-3 py-1 rounded-full">
              <Scale className="w-3.5 h-3.5" />
              Independent Legal Coordination
            </div>
            <h2 className="text-3xl sm:text-4xl font-bold font-serif-legal leading-tight">
              Justice Coordination, Built on{' '}
              <span className="text-amber-400">Cryptographic Trust.</span>
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              Vakilsab connects Clients, Advocates, and Investigation Officers across three isolated portals—without replacing CCTNS or e-Courts.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-8">
            <div className="bg-white/5 border border-white/10 rounded-xl p-3.5 space-y-1">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <div className="text-xs font-bold">SHA-256 & 5-Min HMAC</div>
              <p className="text-[11px] text-slate-400">AES-256-GCM encrypted vault with zero public URLs.</p>
            </div>
            <div className="bg-white/5 border border-white/10 rounded-xl p-3.5 space-y-1">
              <Sparkles className="w-4 h-4 text-amber-400" />
              <div className="text-xs font-bold">BNS / IPC RAG Filter</div>
              <p className="text-[11px] text-slate-400">Auto-maps statutes by incident date (July 1, 2024).</p>
            </div>
            <div className="bg-white/5 border border-white/10 rounded-xl p-3.5 space-y-1">
              <FileCheck2 className="w-4 h-4 text-indigo-300" />
              <div className="text-xs font-bold">BCI Rule 36 Neutral</div>
              <p className="text-[11px] text-slate-400">Unranked advocate discovery & Court-Order NOC override.</p>
            </div>
            <div className="bg-white/5 border border-white/10 rounded-xl p-3.5 space-y-1">
              <Globe className="w-4 h-4 text-sky-300" />
              <div className="text-xs font-bold">4-Language Voice & Text</div>
              <p className="text-[11px] text-slate-400">English, ಕನ್ನಡ, हिन्दी, and తెలుగు case overviews.</p>
            </div>
          </div>
        </div>

        {/* Right Auth Card */}
        <div className="lg:col-span-6 bg-white rounded-3xl shadow-xl border border-slate-200/80 p-6 sm:p-8 flex flex-col justify-center space-y-5">
          <div className="text-center space-y-1">
            <div className="inline-flex p-3 bg-gradient-to-br from-slate-900 to-indigo-950 rounded-2xl text-amber-400 mb-1 shadow-md">
              <Scale className="w-7 h-7" />
            </div>
            <h2 className="text-2xl font-bold font-serif-legal text-slate-900">Sign in to Vakilsab</h2>
            <p className="text-xs text-slate-500">
              Role-based access for Clients, Advocates, and Investigation Officers
            </p>
          </div>

        <div className="flex rounded-lg bg-slate-100 p-1 text-xs font-semibold">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError('');
              setSuccessMsg('');
            }}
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
              setError('');
              setSuccessMsg('');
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

        {successMsg && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs p-3 rounded-lg flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
            <div>
              <p>{successMsg}</p>
              {devOtpHint && (
                <p className="mt-1 font-mono font-bold">
                  Demo OTP: {devOtpHint}
                </p>
              )}
            </div>
          </div>
        )}

        {mode === 'forgot' ? (
          !otpSent ? (
            <form onSubmit={handleSendOtp} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Registered Email *</label>
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your account email"
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold py-2.5 rounded-lg flex items-center justify-center gap-1.5"
              >
                <KeyRound className="w-3.5 h-3.5" />
                {loading ? 'Sending OTP...' : 'Send 6-Digit OTP to Email'}
              </button>
              <button
                type="button"
                onClick={() => setMode('login')}
                className="w-full text-xs text-slate-600 hover:underline py-1"
              >
                Back to Sign In
              </button>
            </form>
          ) : (
            <form onSubmit={handleResetPassword} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">6-Digit OTP *</label>
                <input
                  required
                  type="text"
                  maxLength={6}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  placeholder="Enter 6-digit OTP"
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs font-mono tracking-widest"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">New Password *</label>
                <input
                  required
                  type="password"
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Confirm New Password *</label>
                <input
                  required
                  type="password"
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter new password"
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold py-2.5 rounded-lg"
              >
                {loading ? 'Updating Password...' : 'Confirm & Reset Password'}
              </button>
              <button
                type="button"
                onClick={() => setOtpSent(false)}
                className="w-full text-xs text-slate-600 hover:underline py-1"
              >
                Resend OTP / Change Email
              </button>
            </form>
          )
        ) : (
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
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-medium text-slate-700">Password</label>
                {mode === 'login' && (
                  <button
                    type="button"
                    onClick={() => {
                      setMode('forgot');
                      setOtpSent(false);
                      setError('');
                      setSuccessMsg('');
                    }}
                    className="text-[11px] font-semibold text-indigo-700 hover:underline"
                  >
                    Forgot Password?
                  </button>
                )}
              </div>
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
        )}
        </div>
      </div>
    </div>
  );
}
