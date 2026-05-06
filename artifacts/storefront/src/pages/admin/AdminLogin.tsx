import { useState, type FormEvent } from "react";
import { useLocation } from "wouter";
import PrinceLogo from "@assets/prince-logo-transparent.png";
import { useAdminAuth } from "@/context/AdminAuthContext";
import { AlertCircle, Loader2, Lock, Mail } from "lucide-react";

export default function AdminLogin() {
  const [, navigate] = useLocation();
  const { login }    = useAdminAuth();

  const [email,    setEmail]    = useState("");
  const [password, setPassword] = useState("");
  const [error,    setError]    = useState("");
  const [loading,  setLoading]  = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!email || !password) { setError("Please enter both email and password."); return; }
    setLoading(true);
    setError("");
    const result = await login(email, password);
    setLoading(false);
    if (result.success) {
      navigate("/admin/dashboard");
    } else {
      setError(result.message ?? "Login failed");
    }
  }

  return (
    <div style={s.page}>
      <div style={s.card}>
        {/* Logo */}
        <div style={s.logoWrap}>
          <img
            src={PrinceLogo}
            alt="Prince Rainwear"
            style={{ height: 64, width: "auto", objectFit: "contain", marginBottom: 12, display: "block", margin: "0 auto 12px" }}
          />
          <p style={s.logoSub}>Admin Portal</p>
        </div>

        <form onSubmit={handleSubmit} style={s.form}>
          <div style={s.field}>
            <label style={s.label}>Email Address</label>
            <div style={s.inputWrap}>
              <Mail size={16} style={s.inputIcon} />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@princerainwear.in"
                style={s.input}
                autoComplete="email"
                required
              />
            </div>
          </div>

          <div style={s.field}>
            <label style={s.label}>Password</label>
            <div style={s.inputWrap}>
              <Lock size={16} style={s.inputIcon} />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                style={s.input}
                autoComplete="current-password"
                required
              />
            </div>
          </div>

          {error && (
            <div style={s.errorBox}>
              <AlertCircle size={15} />
              <span>{error}</span>
            </div>
          )}

          <button type="submit" disabled={loading} style={{ ...s.btn, opacity: loading ? 0.75 : 1 }}>
            {loading
              ? <><Loader2 size={16} style={{ animation: "spin 1s linear infinite", marginRight: 8 }} />Signing in…</>
              : "Sign In to Admin"}
          </button>
        </form>

        <p style={s.hint}>🔒 Access restricted to authorised personnel only</p>
      </div>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );
}

const s: Record<string, React.CSSProperties> = {
  page:       { minHeight: "100vh", background: "linear-gradient(135deg,#1A2A4A 0%,#1565C0 100%)", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "'DM Sans',sans-serif", padding: 24 },
  card:       { background: "#fff", borderRadius: 20, padding: "44px 40px", width: "100%", maxWidth: 420, boxShadow: "0 24px 60px rgba(0,0,0,.25)" },
  logoWrap:   { textAlign: "center", marginBottom: 36 },
  logoCircle: { width: 68, height: 68, borderRadius: "50%", background: "linear-gradient(135deg,#1A2A4A,#1565C0)", display: "inline-flex", alignItems: "center", justifyContent: "center", marginBottom: 14 },
  logoText:   { fontWeight: 800, fontSize: 15, letterSpacing: "2px", color: "#1A2A4A", margin: "0 0 4px" },
  logoSub:    { fontSize: 13, color: "#6b7280", margin: 0, fontWeight: 500 },
  form:       { display: "flex", flexDirection: "column", gap: 18 },
  field:      { display: "flex", flexDirection: "column", gap: 7 },
  label:      { fontSize: 13, fontWeight: 700, color: "#374151" },
  inputWrap:  { position: "relative" },
  inputIcon:  { position: "absolute", left: 13, top: "50%", transform: "translateY(-50%)", color: "#9ca3af", pointerEvents: "none" },
  input:      { width: "100%", padding: "11px 14px 11px 38px", border: "1.5px solid #d1d5db", borderRadius: 9, fontSize: 14, outline: "none", fontFamily: "'DM Sans',sans-serif", color: "#1A2A4A", boxSizing: "border-box" },
  errorBox:   { display: "flex", alignItems: "center", gap: 8, background: "#fef2f2", border: "1px solid #fca5a5", borderRadius: 8, padding: "10px 14px", color: "#b91c1c", fontSize: 13 },
  btn:        { padding: "13px", background: "#1565C0", color: "#fff", border: "none", borderRadius: 10, fontWeight: 700, fontSize: 15, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "'DM Sans',sans-serif", marginTop: 4 },
  hint:       { textAlign: "center", fontSize: 12, color: "#9ca3af", marginTop: 24 },
};
