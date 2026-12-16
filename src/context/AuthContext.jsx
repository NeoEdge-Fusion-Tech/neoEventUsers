// src/context/AuthContext.jsx
import { createContext, useState, useEffect } from 'react';
import API from '../api/axios';

export const AuthContext = createContext({});

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Sync forced logout events emitted by the Axios refresh interceptor
  useEffect(() => {
    const handleForceLogout = () => {
      setUser(null);
      sessionStorage.removeItem('access_token');
    };
    window.addEventListener('forceLogout', handleForceLogout);
    return () => window.removeEventListener('forceLogout', handleForceLogout);
  }, []);

  // Check if user is authenticated on app load
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const { data } = await API.post('account/refresh/');
        setUser(data.user);
        if (data.access) {
          sessionStorage.setItem('access_token', data.access);
        }
      } catch {
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    checkAuth();
  }, []);

  const login = async (credentials) => {
    const { data } = await API.post('account/login/', credentials);
    setUser(data.user);
    if (data.access) {
      sessionStorage.setItem('access_token', data.access);
    }
    return data;
  };

  const logout = async () => {
    try {
      await API.post('account/logout/');
    } catch (err) {
      console.log('Logout error', err);
    } finally {
      setUser(null);
      sessionStorage.removeItem('access_token');
    }
  };

  const switchProfile = async (role) => {
    const { data } = await API.post('account/switch-profile/', { role });
    setUser(data.user);
    if (data.access) {
      sessionStorage.setItem('access_token', data.access);
    }
    return data;
  };

  return (
    <AuthContext.Provider value={{ user, setUser, loading, login, logout, switchProfile }}>
      {children}
    </AuthContext.Provider>
  );
};
