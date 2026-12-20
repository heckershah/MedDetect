"use client";
// Custom hook + context that keeps the logged-in user available on every page.
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api } from "@/lib/api";

const AuthContext = createContext(null);

// Reads the expiry time stored inside the JWT (only to log out on time, the server checks it for real)
function tokenExpired(token) {
  try {
    const payload = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
    return payload.exp * 1000 < Date.now();
  } catch {
    return true;
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(null);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true); // true until we know who the visitor is

  const logout = useCallback(() => {
    localStorage.removeItem("token");
    setToken(null);
    setUser(null);
  }, []);

  // Ask the API who this token belongs to
  const loadUser = useCallback(async (newToken) => {
    const me = await api("/users/me", { token: newToken });
    localStorage.setItem("token", newToken);
    setToken(newToken);
    setUser(me);
    return me;
  }, []);

  // On first load, restore a saved session
  useEffect(() => {
    const saved = localStorage.getItem("token");
    if (!saved || tokenExpired(saved)) {
      localStorage.removeItem("token");
      setLoading(false);
      return;
    }
    loadUser(saved).catch(logout).finally(() => setLoading(false));
  }, [loadUser, logout]);

  // log out automatically when the API says the token is no longer valid, or when it expires
  useEffect(() => {
    window.addEventListener("session-expired", logout);
    const timer = setInterval(() => token && tokenExpired(token) && logout(), 30000);
    return () => {
      window.removeEventListener("session-expired", logout);
      clearInterval(timer);
    };
  }, [logout, token]);

  // OAuth2 password flow: the login data is sent as a form, not as JSON
  const login = async (username, password) => {
    const data = await api("/token", { method: "POST", form: new URLSearchParams({ username, password }) });
    return loadUser(data.access_token);
  };

  return <AuthContext.Provider value={{ token, user, loading, login, logout }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
