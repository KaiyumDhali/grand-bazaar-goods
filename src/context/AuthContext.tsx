import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useQueryClient } from "@tanstack/react-query";
import { api, getToken, onTokenChange, setToken } from "@/lib/api";
import type { User } from "@/lib/types";

type AuthContextValue = {
  user: User | null;
  token: string | null;
  /** False until the stored token (if any) has been checked against the API. */
  ready: boolean;
  isAdmin: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (input: {
    name: string;
    email: string;
    password: string;
    phone?: string;
  }) => Promise<User>;
  logout: () => Promise<void>;
  setUser: (user: User) => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [token, setTokenState] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const [initialised, setInitialised] = useState(false);

  // Keep React state in step with the stored token (login, logout, expired token, other tabs).
  useEffect(() => {
    setTokenState(getToken());
    setInitialised(true);
    const unsubscribe = onTokenChange(() => setTokenState(getToken()));
    const onStorage = (e: StorageEvent) => {
      if (e.key === "shopio.token.v1") setTokenState(getToken());
    };
    window.addEventListener("storage", onStorage);
    return () => {
      unsubscribe();
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  // Load the profile whenever there is a token.
  useEffect(() => {
    let cancelled = false;

    // Wait until the stored token has been read (it is unknown during server rendering / first paint).
    if (!initialised) return;

    if (!token) {
      setUser(null);
      setReady(true);
      return;
    }

    setReady(false);
    api.auth
      .me()
      .then((u) => {
        if (!cancelled) setUser(u);
      })
      .catch(() => {
        // 401 already cleared the token; network errors keep the token and just leave the user unknown.
      })
      .finally(() => {
        if (!cancelled) setReady(true);
      });

    return () => {
      cancelled = true;
    };
  }, [token, initialised]);

  const login = useCallback(async (email: string, password: string) => {
    const res = await api.auth.login({ email, password });
    setUser(res.user);
    setToken(res.token);
    return res.user;
  }, []);

  const register = useCallback<AuthContextValue["register"]>(async (input) => {
    const res = await api.auth.register(input);
    setUser(res.user);
    setToken(res.token);
    return res.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.auth.logout();
    } catch {
      // Even if the server is unreachable we still sign out locally.
    }
    setToken(null);
    setUser(null);
    queryClient.removeQueries({ predicate: (q) => q.queryKey[0] === "admin" });
  }, [queryClient]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      token,
      ready,
      isAdmin: user?.role === "admin",
      login,
      register,
      logout,
      setUser,
    }),
    [user, token, ready, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
