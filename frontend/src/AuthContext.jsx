import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { api } from "./api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    if (!localStorage.getItem("agrifood-token")) {
      setReady(true);
      return () => { active = false; };
    }
    api.get("/auth/me")
      .then(({ data }) => { if (active) setUser(data.user); })
      .catch(() => localStorage.removeItem("agrifood-token"))
      .finally(() => { if (active) setReady(true); });
    return () => { active = false; };
  }, []);

  const value = useMemo(() => ({
    user,
    ready,
    async signIn(credentials) {
      const { data } = await api.post("/auth/login", credentials);
      localStorage.setItem("agrifood-token", data.token);
      setUser(data.user);
      return data.user;
    },
    async signUp(profile) {
      const { data } = await api.post("/auth/register", profile);
      localStorage.setItem("agrifood-token", data.token);
      setUser(data.user);
      return data.user;
    },
    signOut() {
      localStorage.removeItem("agrifood-token");
      setUser(null);
    },
    setUser
  }), [user, ready]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside AuthProvider.");
  return value;
}
