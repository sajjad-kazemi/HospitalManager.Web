"use client";

import { ShieldAlert } from "lucide-react";
import { useAuth } from "@/features/auth/providers";
import { PageHeader } from "@/components/ui/primitives";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { session } = useAuth();
  if (!session) return null;
  if (!session.user.roles.includes("Admin")) {
    return <div className="page-content"><PageHeader title="دسترسی ندارید"
      description="این بخش برای مدیر سامانه در دسترس است." icon={ShieldAlert} /></div>;
  }
  return children;
}
