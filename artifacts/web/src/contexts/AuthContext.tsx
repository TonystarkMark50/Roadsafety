import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { setAuthTokenGetter } from "@workspace/api-client-react";

export interface LocalUser {
  id: number;
  name: string;
  email: string;
  phone?: string | null;
  role: string;
  isVerified: boolean;
  isApproved: boolean;
  verifiedBadge?: boolean;
  reportsCount: number;
  civicScore?: number;
  profileImageUrl?: string | null;
  createdAt: string;
}

interface AuthContextValue {
  user: LocalUser | null;
  token: string | null;
  isLoading: boolean;
  setAuth: (token: string, user?: LocalUser) => void;
  clearAuth: () => void;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  token: null,
  isLoading: true,
  setAuth: () => {},
  clearAuth: () => {},
});

const TOKEN_KEY = "roadsosai_token";

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<LocalUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const storedToken = localStorage.getItem(TOKEN_KEY);
    if (!storedToken) {
      setAuthTokenGetter(async () => null);
      setIsLoading(false);
      return;
    }

    setToken(storedToken);
    setAuthTokenGetter(async () => storedToken);

    fetch("/api/auth/me", {
      headers: { Authorization: `Bearer ${storedToken}` },
    })
      .then((r) => {
        if (!r.ok) throw new Error("auth failed");
        return r.json();
      })
      .then((u: LocalUser) => {
        setUser(u);
      })
      .catch(() => {
        localStorage.removeItem(TOKEN_KEY);
        setToken(null);
        setAuthTokenGetter(async () => null);
      })
      .finally(() => setIsLoading(false));
  }, []);

  const setAuth = useCallback((newToken: string, newUser?: LocalUser) => {
    localStorage.setItem(TOKEN_KEY, newToken);
    setToken(newToken);
    setAuthTokenGetter(async () => newToken);
    if (newUser) {
      setUser(newUser);
    } else {
      fetch("/api/auth/me", {
        headers: { Authorization: `Bearer ${newToken}` },
      })
        .then((r) => r.json())
        .then(setUser)
        .catch(() => {});
    }
  }, []);

  const clearAuth = useCallback(() => {
    const storedToken = localStorage.getItem(TOKEN_KEY);
    localStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setUser(null);
    setAuthTokenGetter(async () => null);
    if (storedToken) {
      fetch("/api/auth/logout", {
        method: "POST",
        headers: { Authorization: `Bearer ${storedToken}` },
      }).catch(() => {});
    }
  }, []);

  return (
    <AuthContext.Provider value={{ user, token, isLoading, setAuth, clearAuth }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
