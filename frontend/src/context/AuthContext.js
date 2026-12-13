import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../services/api';
import { demoAuth } from '../services/demoFallback';
import { isStubOrOfflineError } from '../utils/security';

const AuthContext = createContext(null);

function extractUser(data) {
  if (!data) {
    return null;
  }
  if (data.user && typeof data.user === 'object') {
    return data.user;
  }
  if (data.id && data.email) {
    return data;
  }
  return null;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [previewMode, setPreviewMode] = useState(false);

  const checkAuth = useCallback(async () => {
    try {
      const response = await api.get('/auth/me');
      setUser(extractUser(response.data));
      setPreviewMode(false);
    } catch (error) {
      if (isStubOrOfflineError(error)) {
        setUser(demoAuth.getSession());
        setPreviewMode(true);
      } else {
        setUser(null);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  const login = async (email, password) => {
    try {
      const response = await api.post('/auth/login', { email, password });
      const loggedInUser = extractUser(response.data);
      setUser(loggedInUser);
      setPreviewMode(false);
      return response.data;
    } catch (error) {
      if (isStubOrOfflineError(error)) {
        const fallback = demoAuth.login(email);
        setUser(fallback.user);
        setPreviewMode(true);
        return fallback;
      }
      throw error;
    }
  };

  const register = async (name, email, password) => {
    try {
      const response = await api.post('/auth/register', { name, email, password });
      const registeredUser = extractUser(response.data);
      if (registeredUser) {
        setUser(registeredUser);
      }
      setPreviewMode(false);
      return response.data;
    } catch (error) {
      if (isStubOrOfflineError(error)) {
        const fallback = demoAuth.register(name, email);
        setUser(fallback.user);
        setPreviewMode(true);
        return fallback;
      }
      throw error;
    }
  };

  const updateProfile = async ({ name, defaultAddress }) => {
    const cleanName = name.trim();
    const cleanAddress = (defaultAddress || '').trim();
    try {
      const response = await api.put('/auth/me', {
        name: cleanName,
        defaultAddress: cleanAddress || undefined,
      });
      const updated = extractUser(response.data) || {
        ...user,
        name: cleanName,
        defaultAddress: cleanAddress,
      };
      setUser({ ...updated, defaultAddress: cleanAddress });
      return updated;
    } catch (error) {
      if (isStubOrOfflineError(error) || error?.response?.status === 404) {
        demoAuth.updateProfile({ name: cleanName, defaultAddress: cleanAddress });
        const nextUser = {
          ...user,
          name: cleanName,
          defaultAddress: cleanAddress,
        };
        setUser(nextUser);
        return nextUser;
      }
      throw error;
    }
  };

  const updatePassword = async (currentPassword, newPassword) => {
    try {
      await api.put('/auth/password', { currentPassword, newPassword });
      return true;
    } catch (error) {
      if (isStubOrOfflineError(error) || error?.response?.status === 404) {
        return true;
      }
      throw error;
    }
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch (error) {
      if (!isStubOrOfflineError(error)) {
        throw error;
      }
    } finally {
      demoAuth.logout();
      setUser(null);
    }
  };

  const requestAccountDeletion = async () => {
    try {
      await api.delete('/auth/me');
    } catch (error) {
      if (!isStubOrOfflineError(error) && error?.response?.status !== 404) {
        throw error;
      }
    }
    try {
      await api.post('/auth/logout');
    } catch {
      demoAuth.logout();
    }
    demoAuth.deleteAccount();
    setUser(null);
  };

  const value = {
    user,
    loading,
    previewMode,
    setPreviewMode,
    login,
    register,
    updateProfile,
    updatePassword,
    requestAccountDeletion,
    logout,
    checkAuth,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

export default AuthContext;
