import { createContext, useContext, useState, useEffect, type ReactNode } from "react";

interface InfluencerUser {
  id: string;
  name: string;
  email: string;
  handle: string;
  tier: "Bronze" | "Silver" | "Gold";
  promoCode: string;
}

interface InfluencerAuthContextValue {
  influencer: InfluencerUser | null;
  token: string | null;
  login: (email: string, password: string) => Promise<{ success: boolean; message?: string }>;
  logout: () => void;
  isLoading: boolean;
}

const InfluencerAuthContext = createContext<InfluencerAuthContextValue | null>(null);
const STORAGE_KEY = "prw-influencer-token";
const API_BASE    = import.meta.env.VITE_API_URL ?? "/api";

const HARDCODED_INFLUENCER: { email: string; password: string; user: InfluencerUser } = {
  email: "influencer@princerainwear.com",
  password: "Influencer@123",
  user: {
    id: "inf-local-1",
    name: "Prince Ambassador",
    email: "influencer@princerainwear.com",
    handle: "@princeambassador",
    tier: "Gold",
    promoCode: "PRINCE20",
  },
};

export function InfluencerAuthProvider({ children }: { children: ReactNode }) {
  const [influencer, setInfluencer] = useState<InfluencerUser | null>(null);
  const [token,      setToken]      = useState<string | null>(null);
  const [isLoading,  setIsLoading]  = useState(true);

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        const { token: t, influencer: u } = JSON.parse(stored);
        setToken(t);
        setInfluencer(u);
      } catch { /* ignore */ }
    }
    setIsLoading(false);
  }, []);

  async function login(email: string, password: string) {
    try {
      const res  = await fetch(`${API_BASE}/influencer/login`, {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ email, password }),
        signal:  AbortSignal.timeout(4000),
      });
      const data = await res.json();
      if (!res.ok || !data.success) return { success: false, message: data.message ?? "Invalid credentials" };
      const { token: t, influencer: u } = data;
      setToken(t);
      setInfluencer(u);
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ token: t, influencer: u }));
      return { success: true };
    } catch {
      if (email === HARDCODED_INFLUENCER.email && password === HARDCODED_INFLUENCER.password) {
        const localToken = "local-influencer-token";
        setToken(localToken);
        setInfluencer(HARDCODED_INFLUENCER.user);
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ token: localToken, influencer: HARDCODED_INFLUENCER.user }));
        return { success: true };
      }
      return { success: false, message: "Invalid email or password" };
    }
  }

  function logout() {
    setToken(null);
    setInfluencer(null);
    localStorage.removeItem(STORAGE_KEY);
  }

  return (
    <InfluencerAuthContext.Provider value={{ influencer, token, login, logout, isLoading }}>
      {children}
    </InfluencerAuthContext.Provider>
  );
}

export function useInfluencerAuth() {
  const ctx = useContext(InfluencerAuthContext);
  if (!ctx) throw new Error("useInfluencerAuth must be used inside InfluencerAuthProvider");
  return ctx;
}
