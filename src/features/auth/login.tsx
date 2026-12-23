"use client";
import { ThemeSwitch } from "@/components/layout/theme-switch";

import Image from "next/image";
import { useState, type FormEvent } from "react";
import { ArrowLeft, Eye, EyeOff, KeyRound, Mail } from "lucide-react";
import { Brand } from "@/components/layout/brand";
import { useAuth } from "@/features/auth/providers";
import { Button, Input, Notice } from "@/components/ui/primitives";

export function Login() {
  const { login } = useAuth();
  const [pending, setPending] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setPending(true);
    setError("");
    try { await login(String(data.get("email")).trim(), String(data.get("password"))); }
    catch (error) { setError(error instanceof Error ? error.message : "ورود انجام نشد. دوباره تلاش کنید."); }
    finally { setPending(false); }
  }

  return <main className="login">
    <section className="login-form-section">
      <div className="login-inner">
        <header className="login-brand"><Brand eager /><ThemeSwitch /></header>
        <div className="login-card">
          <h1>ورود کارکنان</h1>
          <p>با حساب کاری خود وارد سامانه شوید.</p>
          <form onSubmit={submit} className="login-form">
            <Input id="email" name="email" label="نشانی ایمیل" type="email" icon={Mail} dir="ltr"
              autoCapitalize="none" spellCheck={false} autoComplete="username" required disabled={pending} />
            <Input id="password" name="password" label="رمز عبور" type={revealed ? "text" : "password"} icon={KeyRound}
              dir="ltr" spellCheck={false} autoComplete="current-password" required disabled={pending}
              controlAction={<Button className="password-toggle" variant="ghost" size="icon" icon={revealed ? EyeOff : Eye}
                aria-label={revealed ? "پنهان کردن رمز عبور" : "نمایش رمز عبور"} onClick={() => setRevealed(!revealed)} />} />
            {error && <Notice>{error}</Notice>}
            <Button className="login-submit" type="submit" pending={pending}>{pending ? "در حال ورود…" : "ورود به سامانه"} {!pending && <ArrowLeft size={18} aria-hidden />}</Button>
          </form>
          <p className="login-help">برای دریافت حساب کاربری با مدیر سامانه تماس بگیرید.</p>
        </div>
      </div>
    </section>
    <div className="login-art" aria-hidden="true">
      <Image src="/hospital-ward.webp" alt="" fill preload sizes="(max-width: 760px) 1px, 52vw" />
      <div className="login-art-design" />
    </div>
  </main>;
}
