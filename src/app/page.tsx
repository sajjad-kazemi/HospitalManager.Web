"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Login } from "@/features/auth/login";
import { useAuth } from "@/features/auth/providers";

export default function Home() {
  const { session } = useAuth();
  const router = useRouter();
  useEffect(() => {
    if (session) router.replace("/workspace");
  }, [router, session]);
  return session ? null : <Login />;
}
