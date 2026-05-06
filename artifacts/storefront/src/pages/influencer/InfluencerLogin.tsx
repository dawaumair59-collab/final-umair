import { useState, type FormEvent } from "react";
import { useLocation } from "wouter";
import PrinceLogo from "@assets/prince-logo-transparent.png";
import { useInfluencerAuth } from "@/context/InfluencerAuthContext";
import { AlertCircle, Loader2, Lock, Mail, Star } from "lucide-react";

export default function InfluencerLogin() {
  const [, navigate]               = useLocation();
  const { login }                  = useInfluencerAuth();
  const [email,    setEmail]       = useState("");
  const [password, setPassword]    = useState("");
  const [error,    setError]       = useState("");
  const [loading,  setLoading]     = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!email || !password) { setError("Please enter both email and password."); return; }
    setLoading(true);
    setError("");
    const result = await login(email, password);
    setLoading(false);
    if (result.success) {
      navigate("/influencer/dashboard");
    } else {
      setError(result.message ?? "Login failed");
    }
  }

  return (
    <div style={s.page}>
      <div style={s.card}>
        <div style={s.logoWrap}>
          <img
            src={PrinceLogo}
            alt="Prince Rainwear"
            style={{ height: 64, width: "auto", objectFit: "contain", display: "block", margin: "0 auto 12px" }}
          />
          <p style={s.logoSub}>Influencer Portal</p>
          <p style={s.tagline}>Track your earnings, referrals & campaigns in one place.</p>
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
                placeholder="you@example.com"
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
              : "Sign In to Dashboard"}
          </button>
        </form>

        <div style={s.hintBox}>
          <p style={s.hintTitle}>Test Credentials</p>
          <p style={s.hint}>influencer@princerainwear.com</p>
          <p style={s.hint}>Influencer@123</p>
        </div>

        <p style={s.footer}>
          Not an influencer yet?{" "}
          <a href="mailto:collab@princerainwear.com" style={{ color: "#A8D8EA", textDecoration: "none", fontWeight: 600 }}>
            Apply to collaborate →
          </a>
        </p>
      </div>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );
}

const s: Record<string, React.CSSProperties> = {
  page:      { minHeight: "100vh", background: "linear-gradient(135deg,#1A2A4A 0%,#0d3b7a 60%,#1565C0 100%)", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "'DM Sans',sans-serif", padding: 24 },
  card:      { background: "#fff", borderRadius: 20, padding: "44px 40px", width: "100%", maxWidth: 430, boxShadow: "0 24px 60px rgba(0,0,0,.28)" },
  logoWrap:  { textAlign: "center", marginBottom: 32 },
  badge:     { width: 68, height: 68, borderRadius: "50%", background: "linear-gradient(135deg,#1A2A4A,#1565C0)", display: "inline-flex", alignItems: "center", justifyContent: "center", marginBottom: 14 },
  logoText:  { fontWeight: 800, fontSize: 15, letterSpacing: "2px", color: "#1A2A4A", margin: "0 0 4px" },
  logoSub:   { fontSize: 13, color: "#1565C0", margin: "0 0 10px", fontWeight: 700, letterSpacing: "0.5px", textTransform: "uppercase" },
  tagline:   { fontSize: 13, color: "#6b7280", margin: 0, lineHeight: 1.5 },
  form:      { display: "flex", flexDirection: "column", gap: 18 },
  field:     { display: "flex", flexDirection: "column", gap: 7 },
  label:     { fontSize: 13, fontWeight: 700, color: "#374151" },
  inputWrap: { position: "relative" },
  inputIcon: { position: "absolute", left: 13, top: "50%", transform: "translateY(-50%)", color: "#9ca3af", pointerEvents: "none" },
  input:     { width: "100%", padding: "11px 14px 11px 38px", border: "1.5px solid #d1d5db", borderRadius: 9, fontSize: 14, outline: "none", fontFamily: "'DM Sans',sans-serif", color: "#1A2A4A", boxSizing: "border-box" },
  errorBox:  { display: "flex", alignItems: "center", gap: 8, background: "#fef2f2", border: "1px solid #fca5a5", borderRadius: 8, padding: "10px 14px", color: "#b91c1c", fontSize: 13 },
  btn:       { padding: "13px", background: "linear-gradient(135deg,#1A2A4A,#1565C0)", color: "#fff", border: "none", borderRadius: 10, fontWeight: 700, fontSize: 15, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "'DM Sans',sans-serif", marginTop: 4 },
  hintBox:   { marginTop: 24, background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 10, padding: "14px 16px", textAlign: "center" },
  hintTitle: { margin: "0 0 6px", fontSize: 12, fontWeight: 700, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.5px" },
  hint:      { margin: "2px 0", fontSize: 13, color: "#1A2A4A", fontWeight: 500 },
  footer:    { textAlign: "center", fontSize: 13, color: "#6b7280", marginTop: 20 },
};
