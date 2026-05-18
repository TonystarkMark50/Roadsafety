import { useState } from "react";
import { Link, useLocation } from "wouter";
import { Lock, Eye, EyeOff, AlertCircle, CheckCircle, ArrowLeft } from "lucide-react";

export default function ResetPassword() {
  const [, setLocation] = useLocation();
  const token = new URLSearchParams(window.location.search).get("token") ?? "";

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!password) { setError("Please enter a new password."); return; }
    if (password.length < 6) { setError("Password must be at least 6 characters."); return; }
    if (password !== confirm) { setError("Passwords do not match."); return; }
    if (!token) { setError("Invalid reset link. Please request a new one."); return; }

    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Reset failed. Please try again.");
        return;
      }
      setDone(true);
      setTimeout(() => setLocation("/login"), 3000);
    } catch {
      setError("Unable to reach the server. Please check your connection.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-6" style={{ background: "#0b1426" }}>
      <div style={{ width: "100%", maxWidth: 400 }}>
        <div style={{ marginBottom: 32 }}>
          <Link href="/login">
            <span style={{
              display: "inline-flex", alignItems: "center", gap: 6,
              color: "#64748b", fontSize: 13, cursor: "pointer", textDecoration: "none",
            }}>
              <ArrowLeft style={{ width: 14, height: 14 }} />
              Back to Sign In
            </span>
          </Link>
        </div>

        <div style={{
          padding: 32, borderRadius: 16,
          background: "rgba(255,255,255,0.03)",
          border: "1px solid rgba(255,255,255,0.07)",
        }}>
          {done ? (
            <div style={{ textAlign: "center" }}>
              <div style={{
                width: 56, height: 56, borderRadius: "50%", margin: "0 auto 20px",
                background: "rgba(34,197,94,0.12)",
                display: "flex", alignItems: "center", justifyContent: "center",
              }}>
                <CheckCircle style={{ width: 26, height: 26, color: "#22c55e" }} />
              </div>
              <h1 style={{ fontSize: 22, fontWeight: 700, color: "#f1f5f9", marginBottom: 10 }}>
                Password reset!
              </h1>
              <p style={{ fontSize: 14, color: "#64748b" }}>
                Redirecting you to sign in…
              </p>
            </div>
          ) : (
            <>
              {!token ? (
                <div style={{ textAlign: "center" }}>
                  <AlertCircle style={{ width: 40, height: 40, color: "#ef4444", margin: "0 auto 16px" }} />
                  <h1 style={{ fontSize: 20, fontWeight: 700, color: "#f1f5f9", marginBottom: 10 }}>
                    Invalid reset link
                  </h1>
                  <p style={{ fontSize: 14, color: "#64748b", marginBottom: 20 }}>
                    This link is missing a token. Please request a new password reset.
                  </p>
                  <Link href="/forgot-password">
                    <span style={{ color: "#3b82f6", fontWeight: 600, cursor: "pointer" }}>
                      Request a new link
                    </span>
                  </Link>
                </div>
              ) : (
                <>
                  <div style={{
                    width: 50, height: 50, borderRadius: 12, marginBottom: 20,
                    background: "rgba(59,130,246,0.1)",
                    display: "flex", alignItems: "center", justifyContent: "center",
                  }}>
                    <Lock style={{ width: 22, height: 22, color: "#3b82f6" }} />
                  </div>

                  <h1 style={{ fontSize: 24, fontWeight: 800, color: "#f1f5f9", marginBottom: 8 }}>
                    Set new password
                  </h1>
                  <p style={{ fontSize: 14, color: "#64748b", marginBottom: 24 }}>
                    Choose a strong password for your account.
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
                    <div style={{
                      display: "flex", alignItems: "center", gap: 10,
                      padding: "11px 14px", borderRadius: 10,
                      background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.1)",
                    }}>
                      <Lock style={{ width: 15, height: 15, color: "#475569", flexShrink: 0 }} />
                      <input
                        type={showPw ? "text" : "password"}
                        placeholder="New password (min 6 chars)"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        autoFocus
                        disabled={loading}
                        style={{
                          flex: 1, background: "transparent", border: "none", outline: "none",
                          color: "#f1f5f9", fontSize: 14,
                        }}
                      />
                      <button type="button" onClick={() => setShowPw((v) => !v)}
                        style={{ background: "none", border: "none", cursor: "pointer", padding: 0, color: "#475569" }}>
                        {showPw ? <EyeOff style={{ width: 15, height: 15 }} /> : <Eye style={{ width: 15, height: 15 }} />}
                      </button>
                    </div>

                    <div style={{
                      display: "flex", alignItems: "center", gap: 10,
                      padding: "11px 14px", borderRadius: 10,
                      background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.1)",
                    }}>
                      <Lock style={{ width: 15, height: 15, color: "#475569", flexShrink: 0 }} />
                      <input
                        type={showPw ? "text" : "password"}
                        placeholder="Confirm new password"
                        value={confirm}
                        onChange={(e) => setConfirm(e.target.value)}
                        disabled={loading}
                        style={{
                          flex: 1, background: "transparent", border: "none", outline: "none",
                          color: "#f1f5f9", fontSize: 14,
                        }}
                      />
                    </div>

                    <button
                      type="submit"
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
                      ) : "Reset Password"}
                    </button>
                  </form>
                </>
              )}
            </>
          )}
        </div>
      </div>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } } input::placeholder { color: #334155; }`}</style>
    </div>
  );
}
