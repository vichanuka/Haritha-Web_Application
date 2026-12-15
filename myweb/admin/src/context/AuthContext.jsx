import { createContext, useCallback, useContext, useEffect, useState } from "react";
import api, { refreshSession, setAccessToken, setSessionExpiredHandler } from "../lib/api";

// Admin login state. The session survives page reloads through the httpOnly
// refresh cookie; the access token itself is kept only in memory.
const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);

  const clear = useCallback(() => {
    setAccessToken("");
    setUser(null);
  }, []);

  useEffect(() => {
    setSessionExpiredHandler(clear);
    refreshSession()
      .then((session) => setUser(session?.user ?? null))
      .finally(() => setReady(true));
  }, [clear]);

  // Returns an error message, or null on success
  const login = async (email, password) => {
    try {
      const res = await api.post("/api/user/login", { email, password });
      if (!res.data.success) return res.data.message;
      setAccessToken(res.data.token);
      setUser(res.data.user);
      return null;
    } catch {
      return "Could not reach the server. Please try again.";
    }
  };

  const logout = async () => {
    await api.post("/api/user/logout").catch(() => {});
    clear();
  };

  return (
    <AuthContext.Provider value={{ user, ready, login, logout }}>{children}</AuthContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext);
