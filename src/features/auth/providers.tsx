"use client";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { api, ApiError } from "@/lib/api";
import type { CurrentUser, LoginResult } from "@/lib/contracts";

interface Session { token: string; expiresAt: string; user: CurrentUser }
interface Auth {
  session: Session | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  request: <T>(path: string, options?: RequestInit) => Promise<T>;
}
const AuthContext = createContext<Auth | null>(null);

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(() => new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: 30_000 } },
  }));
  const [session, setSession] = useState<Session | null>(null);
  const logout = useCallback(() => {
    setSession(null);
    queryClient.clear();
  }, [queryClient]);

  useEffect(() => {
    if (!session) return;
    const timeout = window.setTimeout(logout, Math.max(0, Date.parse(session.expiresAt) - Date.now()));
    return () => window.clearTimeout(timeout);
  }, [session, logout]);

  async function request<T>(path: string, options?: RequestInit): Promise<T> {
    try {
      return await api<T>(path, options, session?.token);
    } catch (error) {
      if (error instanceof ApiError && error.status === 401 && session) {
        setSession(current => current?.token === session.token ? null : current);
      }
      throw error;
    }
  }

  useEffect(() => {
    if (!session) queryClient.clear();
  }, [queryClient, session]);

  async function login(email: string, password: string) {
    const result = await api<LoginResult>("/auth/login", {
      method: "POST", body: JSON.stringify({ email, password }),
    });
    const user = await api<CurrentUser>("/auth/me", {}, result.accessToken);
    queryClient.clear();
    setSession({ token: result.accessToken, expiresAt: result.expiresAt, user });
  }
  return (
    <QueryClientProvider client={queryClient}>
      <AuthContext.Provider value={{ session, login, logout, request }}>{children}</AuthContext.Provider>
    </QueryClientProvider>
  );
}
export function useAuth() {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error("useAuth requires Providers");
  return auth;
}
