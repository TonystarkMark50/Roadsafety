import { useState } from "react";
import { Link } from "wouter";
import { Mail, AlertCircle, CheckCircle, ArrowLeft } from "lucide-react";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [devUrl, setDevUrl] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) {
      setError("Please enter your email address.");
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Something went wrong. Please try again.");
        return;
      }
      setSent(true);
      if (data.devResetUrl) setDevUrl(data.devResetUrl);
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
              color: "#64748b", fontSize: 13, cursor: "pointer",
              textDecoration: "none",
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
          {sent ? (
            <div style={{ textAlign: "center" }}>
              <div style={{
                width: 56, height: 56, borderRadius: "50%", margin: "0 auto 20px",
                background: "rgba(34,197,94,0.12)",
                display: "flex", alignItems: "center", justifyContent: "center",
              }}>
                <CheckCircle style={{ width: 26, height: 26, color: "#22c55e" }} />
              </div>
              <h1 style={{ fontSize: 22, fontWeight: 700, color: "#f1f5f9", marginBottom: 10 }}>
                Check your email
              </h1>
              <p style={{ fontSize: 14, color: "#64748b", lineHeight: 1.6 }}>
                If an account exists for <strong style={{ color: "#94a3b8" }}>{email}</strong>, we've sent a password reset link.
              </p>

              {devUrl && (
                <div style={{
                  marginTop: 24, padding: "14px 16px", borderRadius: 10,
                  background: "rgba(59,130,246,0.08)", border: "1px solid rgba(59,130,246,0.2)",
                  textAlign: "left",
                }}>
                  <p style={{ fontSize: 11, color: "#60a5fa", fontWeight: 600, marginBottom: 8 }}>
                    DEV MODE — Reset link (configure SMTP to send real emails):
                  </p>
                  <a
                    href={devUrl}
                    style={{ fontSize: 12, color: "#93c5fd", wordBreak: "break-all", textDecoration: "underline" }}
                  >
                    {devUrl}
                  </a>
                </div>
              )}

              <div style={{ marginTop: 24 }}>
                <Link href="/login">
                  <span style={{
                    display: "inline-block", padding: "10px 20px", borderRadius: 8,
                    background: "rgba(59,130,246,0.12)", border: "1px solid rgba(59,130,246,0.2)",
                    color: "#60a5fa", fontSize: 13, fontWeight: 600, cursor: "pointer",
                  }}>
                    Return to Sign In
                  </span>
                </Link>
              </div>
            </div>
          ) : (
            <>
              <div style={{
                width: 50, height: 50, borderRadius: 12, marginBottom: 20,
                background: "rgba(59,130,246,0.1)",
                display: "flex", alignItems: "center", justifyContent: "center",
              }}>
                <Mail style={{ width: 22, height: 22, color: "#3b82f6" }} />
              </div>

              <h1 style={{ fontSize: 24, fontWeight: 800, color: "#f1f5f9", marginBottom: 8 }}>
                Forgot password?
              </h1>
              <p style={{ fontSize: 14, color: "#64748b", marginBottom: 24, lineHeight: 1.5 }}>
                Enter your email and we'll send you a link to reset your password.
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
                  <Mail style={{ width: 15, height: 15, color: "#475569", flexShrink: 0 }} />
                  <input
                    type="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    autoFocus
                    autoComplete="email"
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
                  ) : "Send Reset Link"}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } } input::placeholder { color: #334155; }`}</style>
    </div>
  );
}
