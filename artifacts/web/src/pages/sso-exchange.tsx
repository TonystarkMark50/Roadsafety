import { useEffect, useRef, useState } from "react";
import { useAuth as useClerkAuth, useUser as useClerkUser } from "@clerk/react";
import { useAuth } from "@/contexts/AuthContext";
import { useLocation } from "wouter";

export default function SSOExchange() {
  const { isSignedIn, getToken, isLoaded } = useClerkAuth();
  const { user, isLoaded: userLoaded } = useClerkUser();
  const { setAuth } = useAuth();
  const [, setLocation] = useLocation();
  const exchanged = useRef(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isLoaded || !userLoaded || !isSignedIn || !user || exchanged.current) return;
    exchanged.current = true;

    async function exchange() {
      try {
        const clerkToken = await getToken();
        const role = sessionStorage.getItem("google_signin_role") || "citizen";
        const inviteCode = sessionStorage.getItem("google_signin_invite_code") || undefined;
        sessionStorage.removeItem("google_signin_role");
        sessionStorage.removeItem("google_signin_invite_code");

        const res = await fetch("/api/auth/google-clerk", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ clerkToken, role, inviteCode }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || "Google sign-in failed. Please try again.");
          setTimeout(() => setLocation("/login"), 3000);
          return;
        }
        setAuth(data.token, data.user);
        setLocation("/dashboard");
      } catch {
        setError("Network error. Please check your connection.");
        setTimeout(() => setLocation("/login"), 3000);
      }
    }

    exchange();
  }, [isLoaded, userLoaded, isSignedIn, user]);

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#0b1426",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        flexDirection: "column",
        gap: 16,
      }}
    >
      {error ? (
        <>
          <p style={{ color: "#f87171", fontSize: 15, margin: 0 }}>{error}</p>
          <p style={{ color: "#94a3b8", fontSize: 13, margin: 0 }}>Redirecting to login…</p>
        </>
      ) : (
        <>
          <div
            style={{
              width: 40,
              height: 40,
              border: "3px solid rgba(99,102,241,0.3)",
              borderTopColor: "#6366f1",
              borderRadius: "50%",
              animation: "spin 0.8s linear infinite",
            }}
          />
          <p style={{ color: "#94a3b8", fontSize: 15, margin: 0 }}>
            Signing you in…
          </p>
        </>
      )}
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
