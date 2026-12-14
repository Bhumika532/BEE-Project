import React, { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';

const AuthContext = createContext(null);

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api').replace(/\/+$/, '');

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const storedUser = localStorage.getItem('contactflow_user');
      return storedUser ? JSON.parse(storedUser) : null;
    } catch {
      return null;
    }
  });

  const [token, setToken] = useState(() => {
    return localStorage.getItem('contactflow_token') || null;
  });

  const [isLoading, setIsLoading] = useState(true);

  // Validate existing session on mount
  useEffect(() => {
    const verifySession = async () => {
      const savedToken = localStorage.getItem('contactflow_token');
      if (savedToken) {
        try {
          const res = await axios.get(`${API_BASE_URL}/auth/me`, {
            headers: { Authorization: `Bearer ${savedToken}` },
          });
          setUser(res.data.data);
          localStorage.setItem('contactflow_user', JSON.stringify(res.data.data));
        } catch (err) {
          console.warn('Session expired or invalid, logging out.');
          logout();
        }
      }
      setIsLoading(false);
    };

    verifySession();
  }, []);

  // Login handler
  const login = async (email, password) => {
    const res = await axios.post(`${API_BASE_URL}/auth/login`, {
      email,
      password,
    });
    const { token: receivedToken, ...userData } = res.data.data;
    setToken(receivedToken);
    setUser(userData);
    localStorage.setItem('contactflow_token', receivedToken);
    localStorage.setItem('contactflow_user', JSON.stringify(userData));
    return res.data;
  };

  // Register handler
  const register = async (name, email, password) => {
    const res = await axios.post(`${API_BASE_URL}/auth/register`, {
      name,
      email,
      password,
    });
    const { token: receivedToken, ...userData } = res.data.data;
    setToken(receivedToken);
    setUser(userData);
    localStorage.setItem('contactflow_token', receivedToken);
    localStorage.setItem('contactflow_user', JSON.stringify(userData));
    return res.data;
  };

  // Logout handler
  const logout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('contactflow_token');
    localStorage.removeItem('contactflow_user');
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: Boolean(token && user),
        isLoading,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export default AuthContext;
