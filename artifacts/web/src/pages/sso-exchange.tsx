import { useEffect } from "react";
import { useLocation } from "wouter";

const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

export default function SSOExchange() {
  const [, setLocation] = useLocation();

  useEffect(() => {
    // SSO is disabled in development mode
    // Redirect back to login
    setLocation(`${basePath}/login`);
  }, [setLocation]);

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
        SSO is disabled in development mode...
      </p>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
