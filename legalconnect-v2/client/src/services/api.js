import axios from 'axios';

export const API_ORIGIN = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
const API_BASE = API_ORIGIN ? `${API_ORIGIN}/api` : '/api';

const api = axios.create({
  baseURL: API_BASE,
  timeout: 45000,
});

api.interceptors.request.use((config) => {
  const token = sessionStorage.getItem('lc_access_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

let refreshPromise = null;

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    if (error.response?.status === 401 && !originalRequest._retry && !originalRequest.url?.includes('/auth/')) {
      originalRequest._retry = true;
      const refreshToken = sessionStorage.getItem('lc_refresh_token');
      if (refreshToken) {
        try {
          if (!refreshPromise) {
            refreshPromise = axios.post(`${API_BASE}/auth/refresh`, { refreshToken }).finally(() => {
              refreshPromise = null;
            });
          }
          const { data } = await refreshPromise;
          sessionStorage.setItem('lc_access_token', data.accessToken);
          sessionStorage.setItem('lc_refresh_token', data.refreshToken);
          originalRequest.headers.Authorization = `Bearer ${data.accessToken}`;
          return api(originalRequest);
        } catch (refreshErr) {
          if (refreshErr.response?.status === 401 || refreshErr.response?.status === 403) {
            sessionStorage.removeItem('lc_access_token');
            sessionStorage.removeItem('lc_refresh_token');
            sessionStorage.removeItem('lc_user');
            window.dispatchEvent(new Event('lc:session-expired'));
          }
        }
      }
    }
    return Promise.reject(error);
  }
);

export async function fetchSignedDocumentUrl(recordId) {
  const { data } = await api.get(`/documents/${recordId}/signed-url`);
  return data;
}

export async function verifyRecordIntegrity(recordId) {
  const { data } = await api.get(`/documents/${recordId}/verify-integrity`);
  return data;
}

export default api;
