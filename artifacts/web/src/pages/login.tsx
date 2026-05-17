import { useState } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/contexts/AuthContext";
import { Shield, AlertCircle, Eye, EyeOff, Mail, Lock, Zap, ArrowRight, Users } from "lucide-react";

export default function Login() {
  const { setAuth } = useAuth();
  const [, setLocation] = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [isGuest, setIsGuest] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      setError("Please enter your email and password.");
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Sign in failed.");
        return;
      }
      setAuth(data.token, data.user);
      setLocation("/dashboard");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleGuest() {
    setIsGuest(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/guest", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Guest login failed.");
        return;
      }
      setAuth(data.token, data.user);
      setLocation("/dashboard");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setIsGuest(false);
    }
  }

  return (
    <div className="min-h-screen bg-background flex overflow-hidden">
      {/* Left panel — hero */}
      <div className="hidden lg:flex flex-col justify-between w-[420px] shrink-0 relative overflow-hidden"
        style={{ background: "linear-gradient(135deg, #0a1628 0%, #0f2044 50%, #0a1a3a 100%)" }}>
        <div style={{
          position: "absolute", inset: 0,
          background: "radial-gradient(ellipse 80% 60% at 50% 0%, rgba(59,130,246,0.18) 0%, transparent 70%)",
          pointerEvents: "none",
        }} />
        <div style={{
          position: "absolute", bottom: -60, right: -60,
          width: 300, height: 300, borderRadius: "50%",
          background: "radial-gradient(circle, rgba(6,182,212,0.12) 0%, transparent 70%)",
          pointerEvents: "none",
        }} />

        <div style={{ padding: "32px 36px", position: "relative" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{
              width: 40, height: 40, borderRadius: 12,
              background: "linear-gradient(135deg, #3b82f6, #1d4ed8)",
              display: "flex", alignItems: "center", justifyContent: "center",
              boxShadow: "0 6px 20px rgba(59,130,246,0.4)",
            }}>
              <Shield style={{ width: 20, height: 20, color: "#fff" }} />
            </div>
            <div>
              <div style={{ fontWeight: 800, fontSize: 18, color: "#f1f5f9", letterSpacing: "-0.02em" }}>RoadSoS AI</div>
              <div style={{ fontSize: 11, color: "rgba(148,163,184,0.6)" }}>Civic Safety Platform</div>
            </div>
          </div>
        </div>

        <div style={{ padding: "0 36px 40px", position: "relative" }}>
          <div style={{
            display: "inline-flex", alignItems: "center", gap: 6, marginBottom: 24,
            padding: "5px 12px", borderRadius: 20,
            background: "rgba(59,130,246,0.15)", border: "1px solid rgba(59,130,246,0.25)",
          }}>
            <Zap style={{ width: 12, height: 12, color: "#60a5fa" }} />
            <span style={{ fontSize: 11, color: "#60a5fa", fontWeight: 600 }}>AI-Powered Civic Safety</span>
          </div>

          <blockquote style={{ fontSize: 20, fontWeight: 700, color: "#f1f5f9", lineHeight: 1.4, marginBottom: 20 }}>
            "Connecting citizens to safer roads, one report at a time."
          </blockquote>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            {[
              { v: "50K+", l: "Reports Filed" },
              { v: "89%", l: "Resolution Rate" },
              { v: "120+", l: "Cities Covered" },
              { v: "2.3hr", l: "Avg Response" },
            ].map((s) => (
              <div key={s.l} style={{
                padding: "14px 16px", borderRadius: 12,
                background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)",
              }}>
                <div style={{ fontSize: 22, fontWeight: 800, color: "#3b82f6" }}>{s.v}</div>
                <div style={{ fontSize: 11, color: "rgba(148,163,184,0.7)", marginTop: 2 }}>{s.l}</div>
              </div>
            ))}
          </div>

          <div style={{ marginTop: 24, display: "flex", gap: 10, alignItems: "center" }}>
            <div style={{ display: "flex" }}>
              {["#3b82f6", "#06b6d4", "#a855f7"].map((c, i) => (
                <div key={c} style={{
                  width: 28, height: 28, borderRadius: "50%",
                  background: c, border: "2px solid #0a1628",
                  marginLeft: i > 0 ? -8 : 0,
                }} />
              ))}
            </div>
            <div style={{ fontSize: 12, color: "rgba(148,163,184,0.7)" }}>
              <span style={{ color: "#60a5fa", fontWeight: 600 }}>5,000+</span> active users this month
            </div>
          </div>
        </div>
      </div>

      {/* Right panel — form */}
      <div className="flex-1 flex items-center justify-center p-8" style={{ background: "#0b1426" }}>
        <div style={{ width: "100%", maxWidth: 400 }}>
          {/* Mobile logo */}
          <div className="lg:hidden flex items-center gap-3 mb-8 justify-center">
            <div style={{
              width: 36, height: 36, borderRadius: 10,
              background: "linear-gradient(135deg, #3b82f6, #1d4ed8)",
              display: "flex", alignItems: "center", justifyContent: "center",
            }}>
              <Shield style={{ width: 18, height: 18, color: "#fff" }} />
            </div>
            <span style={{ fontWeight: 800, fontSize: 18, color: "#f1f5f9" }}>RoadSoS AI</span>
          </div>

          <h1 style={{ fontSize: 28, fontWeight: 800, color: "#f1f5f9", letterSpacing: "-0.02em", marginBottom: 4 }}>
            Welcome back
          </h1>
          <p style={{ fontSize: 14, color: "#64748b", marginBottom: 28 }}>
            Sign in to your account to continue
          </p>

          {error && (
            <div style={{
              display: "flex", alignItems: "flex-start", gap: 10, padding: "12px 14px",
              borderRadius: 10, marginBottom: 20,
              background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.2)",
            }}>
              <AlertCircle style={{ width: 15, height: 15, color: "#ef4444", marginTop: 1, flexShrink: 0 }} />
              <span style={{ fontSize: 13, color: "#ef4444" }}>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div>
              <label style={{ fontSize: 13, fontWeight: 500, color: "#94a3b8", display: "block", marginBottom: 6 }}>
                Email address
              </label>
              <div style={{
                display: "flex", alignItems: "center", gap: 10,
                padding: "11px 14px", borderRadius: 10,
                background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.1)",
                transition: "border-color 0.15s",
              }}
                onFocus={() => {}} onBlur={() => {}}
              >
                <Mail style={{ width: 15, height: 15, color: "#475569", flexShrink: 0 }} />
                <input
                  data-testid="input-email"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  disabled={loading}
                  style={{
                    flex: 1, background: "transparent", border: "none", outline: "none",
                    color: "#f1f5f9", fontSize: 14,
                  }}
                />
              </div>
            </div>

            <div>
              <label style={{ fontSize: 13, fontWeight: 500, color: "#94a3b8", display: "block", marginBottom: 6 }}>
                Password
              </label>
              <div style={{
                display: "flex", alignItems: "center", gap: 10,
                padding: "11px 14px", borderRadius: 10,
                background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.1)",
              }}>
                <Lock style={{ width: 15, height: 15, color: "#475569", flexShrink: 0 }} />
                <input
                  data-testid="input-password"
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  disabled={loading}
                  style={{
                    flex: 1, background: "transparent", border: "none", outline: "none",
                    color: "#f1f5f9", fontSize: 14,
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  style={{ background: "none", border: "none", cursor: "pointer", padding: 0, color: "#475569" }}
                >
                  {showPassword
                    ? <EyeOff style={{ width: 15, height: 15 }} />
                    : <Eye style={{ width: 15, height: 15 }} />
                  }
                </button>
              </div>
            </div>

            <button
              type="submit"
              data-testid="button-submit"
              disabled={loading}
              style={{
                display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
                padding: "13px 20px", borderRadius: 10, border: "none",
                background: loading ? "rgba(59,130,246,0.5)" : "linear-gradient(135deg, #3b82f6, #2563eb)",
                color: "#fff", fontSize: 14, fontWeight: 600, cursor: loading ? "not-allowed" : "pointer",
                boxShadow: loading ? "none" : "0 4px 16px rgba(59,130,246,0.35)",
                transition: "all 0.15s",
              }}
            >
              {loading ? (
                <div style={{ width: 16, height: 16, border: "2px solid rgba(255,255,255,0.3)", borderTopColor: "#fff", borderRadius: "50%", animation: "spin 0.7s linear infinite" }} />
              ) : (
                <>Sign In <ArrowRight style={{ width: 14, height: 14 }} /></>
              )}
            </button>
          </form>

          <div style={{ display: "flex", alignItems: "center", gap: 12, margin: "20px 0" }}>
            <div style={{ flex: 1, height: 1, background: "rgba(255,255,255,0.07)" }} />
            <span style={{ fontSize: 12, color: "#334155" }}>or</span>
            <div style={{ flex: 1, height: 1, background: "rgba(255,255,255,0.07)" }} />
          </div>

          <button
            type="button"
            onClick={handleGuest}
            disabled={isGuest || loading}
            style={{
              display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
              padding: "12px 20px", borderRadius: 10, width: "100%",
              background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.1)",
              color: "#94a3b8", fontSize: 13, fontWeight: 500, cursor: "pointer",
              transition: "all 0.15s",
            }}
          >
            <Users style={{ width: 14, height: 14 }} />
            {isGuest ? "Entering as guest..." : "Continue as Guest"}
          </button>

          <div style={{ marginTop: 16, padding: "10px 14px", borderRadius: 8, background: "rgba(59,130,246,0.06)", border: "1px solid rgba(59,130,246,0.12)" }}>
            <div style={{ fontSize: 11, color: "#475569", marginBottom: 4 }}>Demo accounts</div>
            <div style={{ fontSize: 12, color: "#60a5fa", fontFamily: "monospace" }}>admin@roadsosai.com / password123</div>
          </div>

          <div style={{ marginTop: 24, textAlign: "center", fontSize: 13, color: "#475569" }}>
            No account?{" "}
            <Link href="/register">
              <span style={{ color: "#3b82f6", fontWeight: 600, cursor: "pointer" }} data-testid="link-register">
                Create one
              </span>
            </Link>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        input::placeholder { color: #334155; }
      `}</style>
    </div>
  );
}
