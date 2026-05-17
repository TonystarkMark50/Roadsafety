import { useState } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/contexts/AuthContext";
import { Shield, AlertCircle, Eye, EyeOff, Mail, Lock, User, Phone, Key, ArrowRight, CheckCircle2 } from "lucide-react";
import GoogleSignIn from "@/components/GoogleSignIn";

const ROLE_OPTIONS = [
  { value: "citizen", label: "Citizen", desc: "Report road hazards, track complaints", color: "#3b82f6" },
  { value: "authority", label: "Government Authority", desc: "Resolve complaints, manage zones", color: "#06b6d4", requiresCode: true },
  { value: "emergency", label: "Emergency Services", desc: "Receive SOS alerts, coordinate response", color: "#ef4444" },
];

export default function Register() {
  const { setAuth } = useAuth();
  const [, setLocation] = useLocation();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState("citizen");
  const [inviteCode, setInviteCode] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const selectedRole = ROLE_OPTIONS.find((r) => r.value === role);
  const needsInviteCode = selectedRole?.requiresCode;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !password.trim()) {
      setError("Please fill in all required fields.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          password,
          role,
          phone: phone.trim() || undefined,
          inviteCode: inviteCode.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Registration failed.");
        return;
      }
      setAuth(data.token, data.user);
      setLocation("/dashboard");
    } catch {
      setError("Unable to reach the server. Please check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-6" style={{ background: "#0b1426" }}>
      <div style={{ width: "100%", maxWidth: 480 }}>
        {/* Header */}
        <div style={{ textAlign: "center", marginBottom: 32 }}>
          <img
            src="/logo.svg"
            alt="RoadSoS AI"
            style={{ width: 72, height: 72, marginBottom: 16, filter: "drop-shadow(0 6px 20px rgba(75,168,247,0.5))" }}
          />
          <h1 style={{ fontSize: 28, fontWeight: 800, color: "#f1f5f9", letterSpacing: "-0.02em", marginBottom: 4 }}>
            Join RoadSoS AI
          </h1>
          <p style={{ fontSize: 14, color: "#64748b" }}>
            Create your account and make your city safer
          </p>
        </div>

        <div style={{
          background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.08)",
          borderRadius: 20, padding: 28,
          backdropFilter: "blur(20px)",
        }}>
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

          {/* Role selector */}
          <div style={{ marginBottom: 20 }}>
            <label style={{ fontSize: 13, fontWeight: 500, color: "#94a3b8", display: "block", marginBottom: 10 }}>
              I am a...
            </label>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {ROLE_OPTIONS.map((r) => (
                <button
                  key={r.value}
                  type="button"
                  onClick={() => setRole(r.value)}
                  style={{
                    display: "flex", alignItems: "center", gap: 12, padding: "12px 14px",
                    borderRadius: 10, border: "1px solid",
                    borderColor: role === r.value ? r.color + "50" : "rgba(255,255,255,0.08)",
                    background: role === r.value ? r.color + "10" : "rgba(255,255,255,0.02)",
                    cursor: "pointer", textAlign: "left", transition: "all 0.15s",
                  }}
                >
                  <div style={{
                    width: 36, height: 36, borderRadius: 10, flexShrink: 0,
                    background: role === r.value ? r.color + "20" : "rgba(255,255,255,0.05)",
                    display: "flex", alignItems: "center", justifyContent: "center",
                  }}>
                    <Shield style={{ width: 16, height: 16, color: role === r.value ? r.color : "#475569" }} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 13, fontWeight: 600, color: role === r.value ? "#f1f5f9" : "#94a3b8" }}>
                      {r.label}
                      {r.requiresCode && (
                        <span style={{ marginLeft: 8, fontSize: 10, color: r.color, background: r.color + "15", padding: "1px 6px", borderRadius: 4 }}>
                          Invite Code
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: 11, color: "#475569", marginTop: 1 }}>{r.desc}</div>
                  </div>
                  {role === r.value && <CheckCircle2 style={{ width: 16, height: 16, color: r.color, flexShrink: 0 }} />}
                </button>
              ))}
            </div>
          </div>

          {/* Invite code for authority */}
          {needsInviteCode && (
            <div style={{ marginBottom: 20 }}>
              <label style={{ fontSize: 13, fontWeight: 500, color: "#06b6d4", display: "block", marginBottom: 6 }}>
                Authority Invite Code *
              </label>
              <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "11px 14px", borderRadius: 10, background: "rgba(6,182,212,0.06)", border: "1px solid rgba(6,182,212,0.2)" }}>
                <Key style={{ width: 15, height: 15, color: "#06b6d4", flexShrink: 0 }} />
                <input
                  type="text"
                  placeholder="ROAD_AUTH_2026"
                  value={inviteCode}
                  onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                  style={{ flex: 1, background: "transparent", border: "none", outline: "none", color: "#06b6d4", fontSize: 14, fontFamily: "monospace", letterSpacing: "0.05em" }}
                />
              </div>
              <p style={{ fontSize: 11, color: "#475569", marginTop: 5 }}>
                Contact admin for your invite code. First {4} authority slots may be filled without a code.
              </p>
            </div>
          )}

          {/* Google Sign-Up */}
          <div style={{ marginBottom: 16 }}>
            <GoogleSignIn role={role} inviteCode={inviteCode || undefined} onError={setError} text="signup_with" />
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16 }}>
            <div style={{ flex: 1, height: 1, background: "rgba(255,255,255,0.07)" }} />
            <span style={{ fontSize: 12, color: "#334155" }}>or sign up with email</span>
            <div style={{ flex: 1, height: 1, background: "rgba(255,255,255,0.07)" }} />
          </div>

          <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {/* Full Name */}
            <div>
              <label style={{ fontSize: 13, fontWeight: 500, color: "#94a3b8", display: "block", marginBottom: 6 }}>Full Name *</label>
              <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "11px 14px", borderRadius: 10, background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.1)" }}>
                <User style={{ width: 15, height: 15, color: "#475569", flexShrink: 0 }} />
                <input
                  data-testid="input-name"
                  type="text"
                  placeholder="Raj Kumar"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  disabled={loading}
                  style={{ flex: 1, background: "transparent", border: "none", outline: "none", color: "#f1f5f9", fontSize: 14 }}
                />
              </div>
            </div>

            {/* Email */}
            <div>
              <label style={{ fontSize: 13, fontWeight: 500, color: "#94a3b8", display: "block", marginBottom: 6 }}>Email *</label>
              <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "11px 14px", borderRadius: 10, background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.1)" }}>
                <Mail style={{ width: 15, height: 15, color: "#475569", flexShrink: 0 }} />
                <input
                  data-testid="input-email"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={loading}
                  style={{ flex: 1, background: "transparent", border: "none", outline: "none", color: "#f1f5f9", fontSize: 14 }}
                />
              </div>
            </div>

            {/* Phone */}
            <div>
              <label style={{ fontSize: 13, fontWeight: 500, color: "#94a3b8", display: "block", marginBottom: 6 }}>Phone (optional)</label>
              <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "11px 14px", borderRadius: 10, background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.1)" }}>
                <Phone style={{ width: 15, height: 15, color: "#475569", flexShrink: 0 }} />
                <input
                  data-testid="input-phone"
                  type="tel"
                  placeholder="+91 98765 43210"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  disabled={loading}
                  style={{ flex: 1, background: "transparent", border: "none", outline: "none", color: "#f1f5f9", fontSize: 14 }}
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label style={{ fontSize: 13, fontWeight: 500, color: "#94a3b8", display: "block", marginBottom: 6 }}>Password *</label>
              <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "11px 14px", borderRadius: 10, background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.1)" }}>
                <Lock style={{ width: 15, height: 15, color: "#475569", flexShrink: 0 }} />
                <input
                  data-testid="input-password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Min 6 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={loading}
                  style={{ flex: 1, background: "transparent", border: "none", outline: "none", color: "#f1f5f9", fontSize: 14 }}
                />
                <button type="button" onClick={() => setShowPassword((v) => !v)} style={{ background: "none", border: "none", cursor: "pointer", padding: 0, color: "#475569" }}>
                  {showPassword ? <EyeOff style={{ width: 15, height: 15 }} /> : <Eye style={{ width: 15, height: 15 }} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              data-testid="button-submit"
              disabled={loading}
              style={{
                display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
                padding: "13px 20px", borderRadius: 10, border: "none", marginTop: 4,
                background: loading ? "rgba(59,130,246,0.5)" : "linear-gradient(135deg, #3b82f6, #2563eb)",
                color: "#fff", fontSize: 14, fontWeight: 600, cursor: loading ? "not-allowed" : "pointer",
                boxShadow: loading ? "none" : "0 4px 16px rgba(59,130,246,0.35)",
                transition: "all 0.15s",
              }}
            >
              {loading ? (
                <div style={{ width: 16, height: 16, border: "2px solid rgba(255,255,255,0.3)", borderTopColor: "#fff", borderRadius: "50%", animation: "spin 0.7s linear infinite" }} />
              ) : (
                <>Create Account <ArrowRight style={{ width: 14, height: 14 }} /></>
              )}
            </button>
          </form>
        </div>

        <div style={{ marginTop: 20, textAlign: "center", fontSize: 13, color: "#475569" }}>
          Already have an account?{" "}
          <Link href="/login">
            <span style={{ color: "#3b82f6", fontWeight: 600, cursor: "pointer" }} data-testid="link-login">
              Sign in
            </span>
          </Link>
        </div>
      </div>

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        input::placeholder { color: #334155; }
      `}</style>
    </div>
  );
}
