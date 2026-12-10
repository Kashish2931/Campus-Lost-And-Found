import { STORAGE_KEYS } from '../utils/constants';

const isLocalDev =
  typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  (isLocalDev
    ? 'http://localhost:5000/api'
    : 'https://campus-lost-and-found-r1d3.onrender.com/api');

export function getAuthToken() {
  return localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN);
}

export async function apiRequest(endpoint, options = {}) {
  const { headers: customHeaders = {}, ...restOptions } = options;
  const token = getAuthToken();

  const headers = {
    Accept: 'application/json',
    ...customHeaders
  };

  if (restOptions.body && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  if (token && !headers.Authorization) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...restOptions,
    headers
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok || data.success === false) {
    const error = new Error(data.message || `Request failed (HTTP ${response.status})`);
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}

