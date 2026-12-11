import axios from 'axios';

const baseURL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';
const sessionApi = axios.create({ baseURL, withCredentials: true, timeout: 12000 });
export const api = axios.create({ baseURL, timeout: 12000 });

let accessToken = null;
let sessionUserId = null;
let refreshRequest;
let sessionListener;

function setSession(session) {
  accessToken = session?.accessToken ?? null;
  sessionUserId = session?.user.id ?? null;
  sessionListener?.(session?.user ?? null);
}

export function watchSession(listener) {
  sessionListener = listener;
  return () => {
    if (sessionListener === listener) sessionListener = undefined;
  };
}

// Refresh cookies are shared by tabs. Serialize requests that change the cookie.
function withSessionLock(operation) {
  return navigator.locks ? navigator.locks.request('researchhub-session', operation) : operation();
}

async function startSession(path, credentials) {
  return withSessionLock(async () => {
    const response = await sessionApi.post(path, credentials);
    setSession(response.data.data);
  });
}

export function restoreSession() {
  refreshRequest ??= withSessionLock(async () => {
    try {
      const response = await sessionApi.post('/auth/refresh');
      setSession(response.data.data);
    } catch (error) {
      setSession(null);
      throw error;
    }
  }).finally(() => { refreshRequest = undefined; });
  return refreshRequest;
}

export const authApi = {
  login: (credentials) => startSession('/auth/login', credentials),
  register: (details) => startSession('/auth/register', details),
  logout: () => withSessionLock(async () => {
    await sessionApi.post('/auth/logout');
    setSession(null);
  }),
  me: async () => (await api.get('/auth/me')).data.data,
};

api.interceptors.request.use((config) => {
  config.sessionToken = accessToken;
  config.sessionUserId = sessionUserId;
  if (accessToken) config.headers.set('Authorization', `Bearer ${accessToken}`);
  return config;
});

api.interceptors.response.use(undefined, async (error) => {
  const request = error.config;
  if (error.response?.status !== 401 || !request?.sessionToken || request.retried ||
      !accessToken || request.sessionUserId !== sessionUserId) {
    throw error;
  }
  request.retried = true;
  if (request.sessionToken === accessToken) await restoreSession();
  if (request.sessionUserId !== sessionUserId) throw error;
  return api(request);
});

export function apiMessage(error, fallback) {
  const message = error.response?.data?.message;
  if (Array.isArray(message)) return message.join('. ');
  return typeof message === 'string' ? message : fallback;
}
