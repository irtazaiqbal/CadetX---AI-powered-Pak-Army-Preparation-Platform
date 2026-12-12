import axios from 'axios';

// Set VITE_API_URL in frontend/.env when the API is not on http://localhost:5000
export const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/$/, '');

const api = axios.create({
  baseURL: `${API_URL}/api`,
  withCredentials: true // sends the httpOnly refresh cookie
});

// The short-lived access token lives in memory only. After a page reload it is recovered
// from the refresh cookie (see refreshSession and App.jsx).
let accessToken = null;
let onSessionExpired = () => {};

export function setAccessToken(token) {
  accessToken = token;
}

export function setSessionExpiredHandler(handler) {
  onSessionExpired = handler;
}

// Only one refresh request may be in flight at a time. The server rotates the refresh token on every
// call, so parallel refreshes (React StrictMode, several requests failing together) must share one call.
let refreshPromise = null;

export function refreshSession() {
  if (!refreshPromise) {
    refreshPromise = axios
      .post(`${API_URL}/api/auth/refresh`, null, { withCredentials: true })
      .then(response => {
        accessToken = response.data.accessToken;
        return response.data;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

api.interceptors.request.use(config => {
  if (accessToken) config.headers.Authorization = `Bearer ${accessToken}`;
  return config;
});

// An expired access token (15 minutes) is renewed transparently and the request is retried once.
// If renewal fails or the session was invalidated (e.g. server restart / idle timeout), force re-login.
api.interceptors.response.use(
  response => response,
  async error => {
    const { config, response } = error;
    const isAuthCall = config?.url?.startsWith('/auth/') && config.url !== '/auth/me';

    if (response?.status === 401 && config && !config._retried && !isAuthCall) {
      config._retried = true;
      if (accessToken) {
        try {
          await refreshSession();
          config.headers.Authorization = `Bearer ${accessToken}`;
          return api(config);
        } catch (refreshError) {
          accessToken = null;
          onSessionExpired(refreshError?.response?.data?.message);
          return Promise.reject(error);
        }
      }
      accessToken = null;
      onSessionExpired(response?.data?.message);
    } else if (response?.status === 401 && !isAuthCall) {
      accessToken = null;
      onSessionExpired(response?.data?.message);
    }
    return Promise.reject(error);
  }
);

// Turns an axios error into text that is safe to show to the user.
export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (error.response) return error.response.data?.message || fallback;
  if (error.request) return 'Could not reach the server. Make sure the backend is running.';
  return fallback;
}

export default api;
