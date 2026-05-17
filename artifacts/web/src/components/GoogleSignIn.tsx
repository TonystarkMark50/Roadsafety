import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useLocation } from "wouter";

declare global {
  interface Window {
    google?: any;
  }
}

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
  const { setAuth } = useAuth();
  const [, setLocation] = useLocation();
  const containerRef = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

  useEffect(() => {
    if (!clientId) return;

    const init = () => {
      if (!window.google?.accounts?.id || !containerRef.current) return;

      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: async (response: { credential: string }) => {
          try {
            const res = await fetch("/api/auth/google", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                idToken: response.credential,
                role,
                inviteCode: inviteCode || undefined,
              }),
            });
            const data = await res.json();
            if (!res.ok) {
              onError?.(data.error || "Google sign-in failed.");
              return;
            }
            setAuth(data.token, data.user);
            setLocation("/dashboard");
          } catch {
            onError?.("Network error. Please try again.");
          }
        },
        use_fedcm_for_prompt: false,
      });

      window.google.accounts.id.renderButton(containerRef.current, {
        theme: "outline",
        size: "large",
        width: containerRef.current.offsetWidth || 400,
        text,
        shape: "rectangular",
        logo_alignment: "center",
      });

      setReady(true);
    };

    if (window.google?.accounts?.id) {
      init();
    } else {
      const interval = setInterval(() => {
        if (window.google?.accounts?.id) {
          clearInterval(interval);
          init();
        }
      }, 100);
      return () => clearInterval(interval);
    }
  }, [clientId, role, inviteCode]);

  if (!clientId) return null;

  return (
    <div
      ref={containerRef}
      style={{
        width: "100%",
        minHeight: 44,
        opacity: ready ? 1 : 0,
        transition: "opacity 0.2s",
        display: "flex",
        justifyContent: "center",
      }}
    />
  );
}
