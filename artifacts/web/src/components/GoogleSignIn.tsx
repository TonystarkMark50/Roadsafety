import { useState } from "react";

interface GoogleSignInProps {
  role?: string;
  inviteCode?: string;
  onError?: (msg: string) => void;
  text?: "signin_with" | "signup_with" | "continue_with";
}

export default function GoogleSignIn({
  role = "citizen",
  inviteCode,
  onError,
  text = "signin_with",
}: GoogleSignInProps) {
  const [loading, setLoading] = useState(false);

  const label =
    text === "signup_with"
      ? "Sign up with Google"
      : text === "continue_with"
      ? "Continue with Google"
      : "Sign in with Google";

  async function handleClick() {
    setLoading(true);
    // Google Sign-in is disabled in development
    // To enable, configure VITE_CLERK_PUBLISHABLE_KEY
    onError?.("Google sign-in is disabled in development mode. Use email/password login instead.");
    setLoading(false);
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={true}
      title="Google sign-in is unavailable. Please use email/password login."
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 10,
        width: "100%",
        padding: "11px 16px",
        borderRadius: 10,
        border: "1px solid rgba(255,255,255,0.15)",
        background: "rgba(255,255,255,0.06)",
        color: "#94a3b8",
        fontSize: 14,
        fontWeight: 600,
        cursor: "not-allowed",
        opacity: 0.6,
        transition: "all 0.15s",
        fontFamily: "inherit",
        boxSizing: "border-box",
      }}
    >
      <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" style={{ opacity: 0.6 }}>
        <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
        <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
        <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05" />
        <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
      </svg>
      {label}
    </button>
  );
}
