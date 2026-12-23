import React, { createContext, useState, useContext, useEffect, useCallback } from 'react';
import axios from 'axios';
import { useQueryClient } from '@tanstack/react-query';
import api from '../services/api';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const queryClient = useQueryClient();
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('auth_token'));
  const [loading, setLoading] = useState(true);

  const clearLogin = useCallback(() => {
    localStorage.removeItem('auth_token');
    localStorage.removeItem('user');
    queryClient.clear();
    setToken(null);
    setUser(null);
  }, [queryClient]);

  const logout = useCallback(() => {
    const oldToken = localStorage.getItem('auth_token');

    // Clear this browser first, so a slow or failed request can't leave the
    // login or the private feed behind for the next person
    clearLogin();

    // Then end the login on the server too. The token is passed by hand because
    // it is no longer saved.
    if (oldToken) {
      api.post('/logout', null, { headers: { Authorization: `Bearer ${oldToken}` } })
        .catch(error => console.error('Logout API call failed', error));
    }
  }, [clearLogin]);

  // Here the server goes first: if it can't be reached, the other devices are
  // still logged in and the user has to know that
  const logoutEverywhere = async () => {
    await api.post('/logout-everywhere');
    clearLogin();
  };

  useEffect(() => {
    // Check if we have a token on app start
    if (!token) {
      setLoading(false);
      return;
    }

    // Cancelled on cleanup so a re-run (e.g. React StrictMode) doesn't send a duplicate request
    const controller = new AbortController();

    // Verify token is still valid by calling a protected endpoint
    api.get('/user', { signal: controller.signal })
      .then(response => {
        setUser(response.data);
        setLoading(false);
      })
      .catch(error => {
        if (axios.isCancel(error)) return;
        console.error('Token validation failed', error);
        logout();
        setLoading(false);
      });

    return () => controller.abort();
  }, [token, logout]);

  const login = (userData, authToken) => {
    queryClient.clear(); // never show data saved for another account
    localStorage.setItem('auth_token', authToken);
    localStorage.setItem('user', JSON.stringify(userData));
    setToken(authToken);
    setUser(userData);
  };

  // Keep the logged-in user up to date after they edit their profile
  const updateUser = (userData) => {
    localStorage.setItem('user', JSON.stringify(userData));
    setUser(userData);
  };

  const value = {
    user,
    token,
    login,
    logout,
    logoutEverywhere,
    updateUser,
    loading
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};