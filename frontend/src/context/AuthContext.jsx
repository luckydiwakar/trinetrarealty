import { createContext, useContext, useState, useEffect, useCallback } from "react";
import { api, setAuthToken, getAuthToken } from "../api/client";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [admin, setAdmin] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshAdmin = useCallback(async () => {
    try {
      const res = await api.get("/api/auth/me");
      setAdmin(res.data.admin || null);
    } catch {
      if (getAuthToken()) {
        setAuthToken(null);
      }
      setAdmin(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    api
      .get("/api/auth/me")
      .then((res) => {
        if (active) setAdmin(res.data.admin || null);
      })
      .catch(() => {
        if (active) {
          if (getAuthToken()) setAuthToken(null);
          setAdmin(null);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const login = async (identifier, password, remember = true) => {
    const res = await api.post("/api/auth/login", { identifier, password });
    setAuthToken(res.data.token, remember);
    setAdmin(res.data.admin);
    return res.data.admin;
  };

  const logout = async () => {
    try {
      await api.post("/api/auth/logout");
    } catch {
      // Ignore network errors on logout
    } finally {
      setAuthToken(null);
      setAdmin(null);
    }
  };

  const updateProfile = async (payload) => {
    const res = await api.put("/api/auth/profile", payload);
    setAdmin(res.data.admin);
    return res.data;
  };

  const changePassword = async (payload) => {
    const res = await api.put("/api/auth/password", payload);
    return res.data;
  };

  return (
    <AuthContext.Provider
      value={{
        admin,
        loading,
        isAuthenticated: Boolean(admin),
        login,
        logout,
        refreshAdmin,
        updateProfile,
        changePassword,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}
