import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../services/api';
import en from '../i18n/en.json';
import kn from '../i18n/kn.json';
import hi from '../i18n/hi.json';
import te from '../i18n/te.json';

const TRANSLATIONS = { en, kn, hi, te };

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = sessionStorage.getItem('lc_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [language, setLanguage] = useState(() => localStorage.getItem('lc_lang') || 'en');
  const [loading, setLoading] = useState(false);
  const [sessionAlert, setSessionAlert] = useState('');

  const t = TRANSLATIONS[language] || en;

  const changeLanguage = (lang) => {
    setLanguage(lang);
    localStorage.setItem('lc_lang', lang);
  };

  const persistSession = (data) => {
    sessionStorage.setItem('lc_access_token', data.accessToken);
    sessionStorage.setItem('lc_refresh_token', data.refreshToken);
    sessionStorage.setItem('lc_user', JSON.stringify(data.user));
    setUser(data.user);
    setSessionAlert('');
  };

  const login = async (email, password) => {
    setLoading(true);
    try {
      const { data } = await api.post('/auth/login', { email, password });
      persistSession(data);
      return data.user;
    } finally {
      setLoading(false);
    }
  };

  const register = async (payload) => {
    setLoading(true);
    try {
      const { data } = await api.post('/auth/register', payload);
      persistSession(data);
      return data.user;
    } finally {
      setLoading(false);
    }
  };

  const switchDemoRole = async (personaEmail) => {
    setLoading(true);
    try {
      const { data } = await api.post('/auth/demo-switch', { personaEmail });
      persistSession(data);
      return data.user;
    } finally {
      setLoading(false);
    }
  };

  const logout = useCallback(async () => {
    try {
      const refreshToken = sessionStorage.getItem('lc_refresh_token');
      await api.post('/auth/logout', { refreshToken });
    } catch {
      // ignore
    }
    sessionStorage.removeItem('lc_access_token');
    sessionStorage.removeItem('lc_refresh_token');
    sessionStorage.removeItem('lc_user');
    setUser(null);
  }, []);

  useEffect(() => {
    const handler = () => {
      setSessionAlert('Your session was suspended or expired. Please sign in again.');
      setUser(null);
    };
    window.addEventListener('lc:session-expired', handler);
    return () => window.removeEventListener('lc:session-expired', handler);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        language,
        changeLanguage,
        t,
        login,
        register,
        switchDemoRole,
        logout,
        sessionAlert,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
