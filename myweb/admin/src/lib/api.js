import axios from "axios";

// One configured client for every API call.
// - The access token lives only in memory (not localStorage), so injected
//   scripts cannot steal it from storage.
// - The refresh token is an httpOnly cookie, sent automatically (withCredentials).
// - When a call fails with 401 the client refreshes the access token once and
//   retries the call.

export const API_URL = import.meta.env.VITE_API_URL || "http://localhost:4000";

let accessToken = "";
let onSessionExpired = () => {};

export const setAccessToken = (token) => {
  accessToken = token || "";
};
export const setSessionExpiredHandler = (handler) => {
  onSessionExpired = handler;
};

const api = axios.create({
  baseURL: API_URL,
  withCredentials: true,
  headers: { "X-Client": "admin" },
  // 4xx responses resolve normally so callers can read { success, message };
  // only network errors and 5xx throw.
  validateStatus: (status) => status < 500,
});

api.interceptors.request.use((config) => {
  if (accessToken) config.headers.Authorization = `Bearer ${accessToken}`;
  return config;
});

const AUTH_ROUTES = ["/api/user/login", "/api/user/register", "/api/user/refresh", "/api/user/logout"];
let refreshing = null;

// Asks the API for a new access token using the refresh cookie.
// Returns { token, user } or null when the user is not logged in.
export const refreshSession = async () => {
  if (!refreshing) {
    refreshing = api
      .post("/api/user/refresh")
      .then((res) => (res.data.success ? res.data : null))
      .catch(() => null)
      .finally(() => {
        refreshing = null;
      });
  }
  const data = await refreshing;
  setAccessToken(data?.token);
  return data;
};

api.interceptors.response.use(async (response) => {
  const { config, status } = response;
  if (status !== 401 || config._retried || AUTH_ROUTES.includes(config.url)) return response;
  const session = await refreshSession();
  if (!session) {
    onSessionExpired();
    return response;
  }
  config._retried = true;
  return api(config);
});

export default api;
