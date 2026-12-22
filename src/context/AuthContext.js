import React, { createContext, useState, useContext, useEffect } from 'react';
import axios from 'axios';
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
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('auth_token'));
  const [loading, setLoading] = useState(true);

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
  }, [token]);

  const login = (userData, authToken) => {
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

  const logout = () => {
    // Call logout endpoint to revoke token on server side
    api.post('/logout')
      .catch(error => console.error('Logout API call failed', error))
      .finally(() => {
        localStorage.removeItem('auth_token');
        localStorage.removeItem('user');
        setToken(null);
        setUser(null);
      });
  };

  const value = {
    user,
    token,
    login,
    logout,
    updateUser,
    loading
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};