import axios, { type AxiosResponse } from "axios";
import type { SessionResponse } from "@haritha/shared/types";

// One configured client for every API call.
// - The access token lives only in memory (not localStorage), so injected
//   scripts cannot steal it from storage.
// - The refresh token is an httpOnly cookie, sent automatically (withCredentials).
// - When a call fails with 401 the client refreshes the access token once and
//   retries the call.

declare module "axios" {
  interface InternalAxiosRequestConfig {
    /** Set once a call has been retried after a token refresh */
    _retried?: boolean;
  }
}

export const API_URL: string = import.meta.env.VITE_API_URL || "http://localhost:4000";

let accessToken = "";
let onSessionExpired: () => void = () => {};

export const setAccessToken = (token: string | null | undefined): void => {
  accessToken = token || "";
};
export const setSessionExpiredHandler = (handler: () => void): void => {
  onSessionExpired = handler;
};

const api = axios.create({
  baseURL: `${API_URL}/api/v1`,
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

const AUTH_ROUTES = ["/user/login", "/user/register", "/user/refresh", "/user/logout"];
let refreshing: Promise<SessionResponse | null> | null = null;

/**
 * Asks the API for a new access token using the refresh cookie.
 * Returns { token, user } or null when the user is not logged in.
 */
export const refreshSession = async (): Promise<SessionResponse | null> => {
  if (!refreshing) {
    refreshing = api
      .post<SessionResponse>("/user/refresh")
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

api.interceptors.response.use(async (response: AxiosResponse) => {
  const { config, status } = response;
  if (status !== 401 || config._retried || AUTH_ROUTES.includes(config.url ?? "")) return response;
  const session = await refreshSession();
  if (!session) {
    onSessionExpired();
    return response;
  }
  config._retried = true;
  return api(config);
});

export default api;
