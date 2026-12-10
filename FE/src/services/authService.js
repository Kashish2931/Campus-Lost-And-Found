import { apiRequest } from './api';
import { STORAGE_KEYS } from '../utils/constants';

export function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());
}

export function getUserRole(user) {
  return user && user.role ? user.role : 'user';
}

export function isAdmin(user) {
  return getUserRole(user) === 'admin';
}

export function getStoredToken() {
  return localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN);
}

export function saveStoredToken(token) {
  if (token) {
    localStorage.setItem(STORAGE_KEYS.AUTH_TOKEN, token);
  }
}

export function getStoredUser() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.CURRENT_USER);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.password !== undefined) {
      delete parsed.password;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveStoredUser(user) {
  if (!user) return;
  const safeUser = {
    id: user.id || user._id,
    name: user.name,
    email: user.email,
    role: user.role || 'user',
    active: user.active !== false
  };
  localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(safeUser));
}

export function clearSessionStorage() {
  localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
  localStorage.removeItem(STORAGE_KEYS.AUTH_TOKEN);
}

export async function registerUser({ name, email, password }) {
  return apiRequest('/auth/register', {
    method: 'POST',
    body: JSON.stringify({ name, email, password })
  });
}

export async function loginUser({ email, password }) {
  return apiRequest('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password })
  });
}

export async function fetchCurrentUser() {
  return apiRequest('/auth/me', {
    method: 'GET'
  });
}

