// src/api/axios.js
import axios from 'axios';

const API = axios.create({
  baseURL: import.meta.env.VITE_API_URL || import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/',
  withCredentials: true, // CRITICAL for cookies (refresh token)
  timeout: 15000,
});

// Request Interceptor - Attach Access Token
API.interceptors.request.use((config) => {
  const token = sessionStorage.getItem('access_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Single-flight refresh promise so parallel 401s don't race against rotating refresh tokens
let refreshPromise = null;

// Response Interceptor - Handle Token Expiration
API.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // Prevent infinite loop if refresh token request itself fails with 401
    // or if the user is explicitly trying to log in.
    if (
      originalRequest?.url &&
      (originalRequest.url.includes('account/refresh/') ||
        originalRequest.url.includes('account/login/'))
    ) {
      return Promise.reject(error);
    }

    // Only attempt refresh on 401 and if we haven't already tried
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        if (!refreshPromise) {
          refreshPromise = API.post('account/refresh/')
            .then(({ data }) => {
              if (data?.access) {
                sessionStorage.setItem('access_token', data.access);
              }
              return data.access;
            })
            .finally(() => {
              refreshPromise = null;
            });
        }

        const newAccessToken = await refreshPromise;
        if (newAccessToken) {
          originalRequest.headers = originalRequest.headers || {};
          originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
        }

        return API(originalRequest);
      } catch (refreshError) {
        console.error('Refresh token failed');
        sessionStorage.removeItem('access_token');
        window.dispatchEvent(new Event('forceLogout'));
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

export default API;
