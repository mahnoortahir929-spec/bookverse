import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api, getStoredToken, setStoredToken } from '../services/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(getStoredToken()));
  const [libraryIds, setLibraryIds] = useState(new Set());
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalReason, setAuthModalReason] = useState('');
  const [categories, setCategories] = useState([]);

  const refreshCategories = useCallback(async () => {
    try {
      const data = await api.getCategories();
      setCategories(data.categories || []);
    } catch {
      // ignore
    }
  }, []);

  const refreshLibraryIds = useCallback(async () => {
    if (!getStoredToken()) {
      setLibraryIds(new Set());
      return;
    }
    try {
      const data = await api.getLibrary();
      setLibraryIds(new Set(data.ids || []));
    } catch {
      setLibraryIds(new Set());
    }
  }, []);

  const refreshUser = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const data = await api.me();
      setUser(data.user);
      await refreshLibraryIds();
    } catch {
      setStoredToken(null);
      setUser(null);
      setLibraryIds(new Set());
    } finally {
      setLoading(false);
    }
  }, [refreshLibraryIds]);

  useEffect(() => {
    refreshCategories();
    refreshUser();
  }, [refreshCategories, refreshUser]);

  const login = async (email, password) => {
    const data = await api.login({ email, password });
    setStoredToken(data.token);
    setUser(data.user);
    await refreshLibraryIds();
    setAuthModalOpen(false);
    setAuthModalReason('');
    return data.user;
  };

  const register = async (name, email, password) => {
    const data = await api.register({ name, email, password });
    setStoredToken(data.token);
    setUser(data.user);
    await refreshLibraryIds();
    setAuthModalOpen(false);
    setAuthModalReason('');
    return data.user;
  };

  const logout = () => {
    setStoredToken(null);
    setUser(null);
    setLibraryIds(new Set());
  };

  const updatePreferences = async (patch) => {
    if (!user) return patch;
    const data = await api.updatePreferences(patch);
    setUser((prev) => (prev ? { ...prev, preferences: data.preferences } : prev));
    return data.preferences;
  };

  const openAuthModal = (reason = '') => {
    setAuthModalReason(reason);
    setAuthModalOpen(true);
  };

  const toggleLibraryBook = async (bookId) => {
    if (!user) {
      openAuthModal('Sign in to save books to your personal library.');
      return null;
    }
    const currentlySaved = libraryIds.has(bookId);
    if (currentlySaved) {
      await api.removeFromLibrary(bookId);
      setLibraryIds((prev) => {
        const next = new Set(prev);
        next.delete(bookId);
        return next;
      });
      return false;
    } else {
      await api.addToLibrary(bookId);
      setLibraryIds((prev) => {
        const next = new Set(prev);
        next.add(bookId);
        return next;
      });
      return true;
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        categories,
        refreshCategories,
        libraryIds,
        refreshLibraryIds,
        refreshUser,
        login,
        register,
        logout,
        updatePreferences,
        toggleLibraryBook,
        authModalOpen,
        setAuthModalOpen,
        authModalReason,
        openAuthModal
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
