"use client";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { api, ApiError } from "@/lib/api";
import type { CurrentUser, LoginResult } from "@/lib/contracts";

interface Session { token: string; expiresAt: string; user: CurrentUser }
const key = "hospital.session";
const profile = "hospital.profile";

function clearSaved() {
  try { sessionStorage.removeItem(key); } catch { /* Storage blocked */ }
  try { localStorage.removeItem(profile); } catch { /* Storage blocked */ }
}

function saveName(user: CurrentUser) {
  try { localStorage.setItem(profile, JSON.stringify([user.firstName, user.lastName])); }
  catch { /* Optional display cache */ }
}

function readSaved(): LoginResult | null {
  try {
    const data = JSON.parse(sessionStorage.getItem(key) ?? "null");
    if (typeof data?.accessToken === "string" && data.accessToken &&
        typeof data.expiresAt === "string" && Date.parse(data.expiresAt) > Date.now()) return data;
    if (data) clearSaved();
  } catch { clearSaved(); }
  return null;
}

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
  const [restoring, setRestoring] = useState(true);
  const [failed, setFailed] = useState(false);
  const [attempt, retry] = useState(0);
  const logout = useCallback(() => {
    clearSaved();
    setRestoring(false);
    setFailed(false);
    setSession(null);
    queryClient.clear();
  }, [queryClient]);

  useEffect(() => {
    if (!session) return;
    const timeout = window.setTimeout(logout, Math.max(0, Date.parse(session.expiresAt) - Date.now()));
    return () => window.clearTimeout(timeout);
  }, [session, logout]);

  useEffect(() => {
    const controller = new AbortController();
    const {signal} = controller;
    async function restore() {
      const saved = readSaved();
      if (!saved) { setRestoring(false); return; }
      try {
        const user = await api<CurrentUser>("/auth/me", {signal}, saved.accessToken);
        if (signal.aborted) return;
        saveName(user);
        setSession({token:saved.accessToken, expiresAt:saved.expiresAt, user});
        setRestoring(false);
      } catch (error) {
        if (signal.aborted) return;
        if (error instanceof ApiError && error.status === 401) logout();
        else setFailed(true);
      }
    }
    void restore();
    return () => controller.abort();
  }, [attempt, logout]);

  const pathname = usePathname();
  const refreshUser = useCallback(async (signal?: AbortSignal) => {
    if (!session) return;
    try {
      const user = await api<CurrentUser>("/auth/me", {signal}, session.token);
      if (signal?.aborted) return;
      if (JSON.stringify([...user.permissions].sort()) !== JSON.stringify([...session.user.permissions].sort())) {
        setSession(current => current === session ? {...session,user} : current);
        queryClient.clear();
      }
    } catch (error) {
      if (error instanceof ApiError && error.status===401)
        setSession(current => current?.token === session.token ? null : current);
    }
  }, [session,queryClient]);
  useEffect(() => {
    const controller = new AbortController();
    const refresh = () => { void refreshUser(controller.signal); };
    refresh();
    window.addEventListener("focus",refresh);
    return () => { controller.abort(); window.removeEventListener("focus",refresh); };
  },[refreshUser,pathname]);
  async function request<T>(path: string, options?: RequestInit): Promise<T> {
    return api<T>(path, options, session?.token, {
      onUnauthorized: () => setSession(current => current?.token === session?.token ? null : current),
      onForbidden: refreshUser,
    });
  }

  useEffect(() => {
    if (!restoring && !session) {
      queryClient.clear();
      clearSaved();
    }
  }, [queryClient, restoring, session]);

  async function login(email: string, password: string) {
    const result = await api<LoginResult>("/auth/login", {
      method: "POST", body: JSON.stringify({ email, password }),
    });
    const user = await api<CurrentUser>("/auth/me", {}, result.accessToken);
    queryClient.clear();
    try { sessionStorage.setItem(key, JSON.stringify({accessToken:result.accessToken, expiresAt:result.expiresAt})); }
    catch { /* Keep in-memory login available when browser storage is blocked. */ }
    saveName(user);
    setSession({ token: result.accessToken, expiresAt: result.expiresAt, user });
  }
  if (restoring) return <main className="grid min-h-screen place-content-center gap-4 text-center">
    {failed ? <>
      <p role="alert">بررسی نشست ممکن نشد. اتصال به سامانه را بررسی کنید.</p>
      <button className="button button-primary" onClick={() => {setFailed(false); retry(n => n+1);}}>تلاش دوباره</button>
      <button className="button button-outline" onClick={logout}>خروج</button>
    </> : <p role="status">در حال بررسی نشست…</p>}
  </main>;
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
