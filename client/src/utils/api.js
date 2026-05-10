// src/utils/api.js
// A configured Axios instance that automatically:
//  1. Attaches the JWT access token to every request
//  2. On 401 error, tries to refresh the token and retries the request

import axios from 'axios';

const api = axios.create({
  baseURL: '/api', // Vite proxy forwards this to http://localhost:5000/api
  timeout: 10000,
});

// Request interceptor: attach the token before every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('accessToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor: handle token expiry (401)
api.interceptors.response.use(
  (response) => response, // if success, pass through
  async (error) => {
    const original = error.config;

    // If we get a 401 and haven't retried yet
    if (error.response?.status === 401 && !original._retry) {
      original._retry = true;

      const refreshToken = localStorage.getItem('refreshToken');
      if (refreshToken) {
        try {
          const { data } = await axios.post('/api/auth/refresh', { refreshToken });
          localStorage.setItem('accessToken', data.accessToken);
          original.headers.Authorization = `Bearer ${data.accessToken}`;
          return api(original); // retry the original request
        } catch {
          // Refresh failed — clear tokens and redirect to login
          localStorage.removeItem('accessToken');
          localStorage.removeItem('refreshToken');
          window.location.href = '/login';
        }
      }
    }

    return Promise.reject(error);
  }
);

export default api;
