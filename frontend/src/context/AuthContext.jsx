import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import api, { TOKEN_KEY } from "@/lib/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const { data } = await api.get("/auth/session");
      setUser(data || null);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  const applyAuth = (data) => {
    queryClient.clear();
    localStorage.setItem(TOKEN_KEY, data.token);
    setUser(data.user);
    return data.user;
  };

  const value = {
    user,
    loading,
    login: async (email, password) => applyAuth((await api.post("/auth/login", { email, password })).data),
    register: async (name, email, password) => applyAuth((await api.post("/auth/register", { name, email, password })).data),
    googleLogin: async (credential) => applyAuth((await api.post("/auth/google", { credential })).data),
    logout: async () => {
      await api.post("/auth/logout").catch(() => {});
      localStorage.removeItem(TOKEN_KEY);
      setUser(null);
      await queryClient.cancelQueries();
      queryClient.clear();
    },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
