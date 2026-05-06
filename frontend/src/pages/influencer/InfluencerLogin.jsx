import { useState } from "react";
import { useNavigate } from "react-router-dom";

const API_BASE = import.meta.env.VITE_API_URL ?? "/api";

export default function InfluencerLogin() {
  const navigate = useNavigate();
  const [form, setForm]       = useState({ email: "", password: "" });
  const [error, setError]     = useState("");
  const [loading, setLoading] = useState(false);

  function handleChange(e) {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    setError("");
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res  = await fetch(`${API_BASE}/influencer/login`, {
        method:      "POST",
        headers:     { "Content-Type": "application/json" },
        credentials: "include",
        body:        JSON.stringify(form),
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        setError(data.message ?? "Login failed. Please check your credentials.");
        return;
      }

      localStorage.setItem("influencerToken", data.token);
      navigate("/influencer/dashboard");
    } catch {
      setError("Unable to reach the server. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={styles.page}>
      <div style={styles.card}>
        {/* Brand header */}
        <div style={styles.header}>
          <div style={styles.logo}>☂</div>
          <h1 style={styles.brand}>PRINCE RAINWEAR</h1>
          <p style={styles.subtitle}>Influencer Portal</p>
        </div>

        <h2 style={styles.title}>Sign In</h2>

        <form onSubmit={handleSubmit} style={styles.form}>
          <div style={styles.field}>
            <label style={styles.label} htmlFor="email">Email Address</label>
            <input
              id="email"
              name="email"
              type="email"
              required
              autoComplete="email"
              placeholder="you@example.com"
              value={form.email}
              onChange={handleChange}
              style={styles.input}
            />
          </div>

          <div style={styles.field}>
            <label style={styles.label} htmlFor="password">Password</label>
            <input
              id="password"
              name="password"
              type="password"
              required
              autoComplete="current-password"
              placeholder="••••••••"
              value={form.password}
              onChange={handleChange}
              style={styles.input}
            />
          </div>

          {error && <p style={styles.error}>{error}</p>}

          <button
            type="submit"
            disabled={loading}
            style={{ ...styles.btn, opacity: loading ? 0.7 : 1 }}
          >
            {loading ? "Signing in…" : "Sign In"}
          </button>
        </form>

        <p style={styles.help}>
          Don't have access?{" "}
          <a href="mailto:admin@princerainwear.com" style={styles.link}>
            Contact us
          </a>
        </p>
      </div>
    </div>
  );
}

const styles = {
  page: {
    minHeight:       "100vh",
    background:      "linear-gradient(135deg, #A8D8EA 0%, #1A2A4A 100%)",
    display:         "flex",
    alignItems:      "center",
    justifyContent:  "center",
    padding:         "24px",
    fontFamily:      "'Segoe UI', Arial, sans-serif",
  },
  card: {
    background:   "#ffffff",
    borderRadius: "16px",
    padding:      "40px 36px",
    width:        "100%",
    maxWidth:     "420px",
    boxShadow:    "0 20px 60px rgba(26,42,74,0.18)",
  },
  header: {
    textAlign:    "center",
    marginBottom: "28px",
  },
  logo: {
    fontSize:     "40px",
    lineHeight:   1,
    marginBottom: "6px",
  },
  brand: {
    margin:       "0",
    fontSize:     "18px",
    fontWeight:   "800",
    letterSpacing: "2px",
    color:        "#1A2A4A",
  },
  subtitle: {
    margin:     "4px 0 0",
    fontSize:   "13px",
    color:      "#A8D8EA",
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: "1px",
  },
  title: {
    margin:       "0 0 24px",
    fontSize:     "22px",
    fontWeight:   "700",
    color:        "#1A2A4A",
    textAlign:    "center",
  },
  form: {
    display:       "flex",
    flexDirection: "column",
    gap:           "18px",
  },
  field: {
    display:       "flex",
    flexDirection: "column",
    gap:           "6px",
  },
  label: {
    fontSize:   "13px",
    fontWeight: "600",
    color:      "#374151",
  },
  input: {
    padding:      "11px 14px",
    border:       "1.5px solid #d1d5db",
    borderRadius: "8px",
    fontSize:     "15px",
    color:        "#1f2937",
    outline:      "none",
    transition:   "border-color 0.2s",
  },
  error: {
    margin:       "0",
    padding:      "10px 14px",
    background:   "#fef2f2",
    border:       "1px solid #fecaca",
    borderRadius: "8px",
    color:        "#b91c1c",
    fontSize:     "14px",
  },
  btn: {
    padding:       "13px",
    background:    "#1565C0",
    color:         "#fff",
    border:        "none",
    borderRadius:  "8px",
    fontSize:      "16px",
    fontWeight:    "700",
    cursor:        "pointer",
    letterSpacing: "0.5px",
    transition:    "background 0.2s",
    marginTop:     "4px",
  },
  help: {
    textAlign:  "center",
    fontSize:   "13px",
    color:      "#6b7280",
    marginTop:  "20px",
    marginBottom: "0",
  },
  link: {
    color:          "#1565C0",
    textDecoration: "none",
    fontWeight:     "600",
  },
};
