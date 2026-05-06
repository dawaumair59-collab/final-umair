import { createContext, useContext, useState, useEffect, type ReactNode } from "react";

interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: string;
}

interface AdminAuthContextValue {
  admin: AdminUser | null;
  token: string | null;
  login: (email: string, password: string) => Promise<{ success: boolean; message?: string }>;
  logout: () => void;
  isLoading: boolean;
}

const AdminAuthContext = createContext<AdminAuthContextValue | null>(null);
const STORAGE_KEY = "prw-admin-token";
const API_BASE    = import.meta.env.VITE_API_URL ?? "/api";

export function AdminAuthProvider({ children }: { children: ReactNode }) {
  const [admin,     setAdmin]     = useState<AdminUser | null>(null);
  const [token,     setToken]     = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        const { token: t, admin: a } = JSON.parse(stored);
        setToken(t);
        setAdmin(a);
      } catch { /* ignore */ }
    }
    setIsLoading(false);
  }, []);

  async function login(email: string, password: string) {
    // Hardcoded fallback credentials (works without backend)
    const HARDCODED: { email: string; password: string; user: AdminUser } = {
      email: "admin@princerainwear.com",
      password: "Admin@123",
      user: { id: "admin-local-1", name: "Admin", email: "admin@princerainwear.com", role: "admin" },
    };

    try {
      const res  = await fetch(`${API_BASE}/admin/login`, {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ email, password }),
        signal:  AbortSignal.timeout(4000),
      });
      const data = await res.json();
      if (!res.ok || !data.success) return { success: false, message: data.message ?? "Invalid credentials" };
      const { token: t, admin: a } = data;
      setToken(t);
      setAdmin(a);
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ token: t, admin: a }));
      return { success: true };
    } catch {
      // API offline — fall back to hardcoded credentials
      if (email === HARDCODED.email && password === HARDCODED.password) {
        const localToken = "local-admin-token";
        setToken(localToken);
        setAdmin(HARDCODED.user);
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ token: localToken, admin: HARDCODED.user }));
        return { success: true };
      }
      return { success: false, message: "Invalid email or password" };
    }
  }

  function logout() {
    setToken(null);
    setAdmin(null);
    localStorage.removeItem(STORAGE_KEY);
  }

  return (
    <AdminAuthContext.Provider value={{ admin, token, login, logout, isLoading }}>
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth() {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) throw new Error("useAdminAuth must be used inside AdminAuthProvider");
  return ctx;
}
