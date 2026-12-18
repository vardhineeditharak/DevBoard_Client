import axios from 'axios';

let inMemoryToken: string | null = null;

export function setAccessToken(token: string | null) {
  inMemoryToken = token;
}

function resolveApiUrl(): string {
  const configured = import.meta.env.VITE_API_URL?.trim();

  if (import.meta.env.PROD) {
    if (!configured) {
      throw new Error('VITE_API_URL must be configured in production builds');
    }
    const parsed = new URL(configured);
    if (parsed.protocol !== 'https:') {
      throw new Error('VITE_API_URL must use HTTPS in production');
    }
    return configured;
  }

  return configured || 'http://localhost:5000/api';
}

export const api = axios.create({
  baseURL: resolveApiUrl(),
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  if (inMemoryToken) {
    config.headers.Authorization = `Bearer ${inMemoryToken}`;
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      inMemoryToken = null;
      if (window.location.pathname !== '/login' && window.location.pathname !== '/register') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(err);
  }
);
