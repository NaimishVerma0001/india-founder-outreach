import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export const api = axios.create({
  baseURL: API_BASE,
  timeout: 30000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('outreach_session_token');
  if (token) {
    config.headers['X-Session-Token'] = token;
  }
  return config;
});

export function saveSession(profileId, sessionToken) {
  if (profileId) localStorage.setItem('outreach_profile_id', String(profileId));
  if (sessionToken) localStorage.setItem('outreach_session_token', sessionToken);
}

export function getSavedSession() {
  const profileId = localStorage.getItem('outreach_profile_id');
  const sessionToken = localStorage.getItem('outreach_session_token');
  return {
    profileId: profileId ? Number(profileId) : null,
    sessionToken: sessionToken || null,
  };
}

export function clearSession() {
  localStorage.removeItem('outreach_profile_id');
  localStorage.removeItem('outreach_session_token');
}