import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  clearSessionStorage,
  fetchCurrentUser,
  getStoredToken,
  getStoredUser,
  isAdmin as checkIsAdmin,
  loginUser,
  registerUser,
  saveStoredToken,
  saveStoredUser
} from '../services/authService';
import { ensureLocalAdminCatalog } from '../services/itemService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const token = getStoredToken();
    return token ? getStoredUser() : null;
  });
  const [loading, setLoading] = useState(() => Boolean(getStoredToken()));

  const refreshUser = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      clearSessionStorage();
      setUser(null);
      setLoading(false);
      return null;
    }

    try {
      const result = await fetchCurrentUser();
      const profile = {
        id: result.data.id || result.data._id,
        name: result.data.name,
        email: result.data.email,
        role: result.data.role || 'user',
        active: result.data.active !== false
      };
      saveStoredUser(profile);
      ensureLocalAdminCatalog(profile);
      setUser(profile);
      return profile;
    } catch (error) {
      if (error.status === 401 || error.status === 403) {
        clearSessionStorage();
        setUser(null);
      } else {
        console.warn('Session verification notice:', error.message);
      }
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = useCallback(async ({ email, password }) => {
    const result = await loginUser({ email, password });

    if (result.token) {
      saveStoredToken(result.token);
    }

    const authenticatedUser = {
      id: result.data.id || result.data._id,
      name: result.data.name,
      email: result.data.email,
      role: result.data.role || 'user',
      active: result.data.active !== false
    };

    saveStoredUser(authenticatedUser);
    ensureLocalAdminCatalog(authenticatedUser);
    setUser(authenticatedUser);
    return authenticatedUser;
  }, []);

  const register = useCallback(async ({ name, email, password }) => {
    return registerUser({ name, email, password });
  }, []);

  const logout = useCallback(() => {
    clearSessionStorage();
    setUser(null);
  }, []);

  const value = {
    user,
    loading,
    isAuthenticated: Boolean(user && getStoredToken()),
    isAdmin: checkIsAdmin(user),
    login,
    register,
    logout,
    refreshUser
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}

