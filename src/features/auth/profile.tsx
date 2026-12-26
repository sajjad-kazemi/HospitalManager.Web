"use client";

import { Mail, ShieldCheck, UserRound } from "lucide-react";
import { PageHeader } from "@/components/ui/primitives";
import { RoleBadges } from "@/components/ui/role-controls";
import { permissionLabel } from "@/features/permissions/labels";
import { persianDigits } from "@/lib/fa";
import { useAuth } from "./providers";

export function Profile() {
  const { session } = useAuth();
  if (!session) return null;
  const { user } = session;
  const permissions = [...new Set(user.permissions)].map(permissionLabel)
    .sort((a, b) => a.localeCompare(b, "fa"));

  return <div className="page-content">
    <PageHeader title="پروفایل من" icon={UserRound} description="مشخصات حساب کاربری و دسترسی‌های شما" />
    <section className="profile-card profile-identity" aria-label="مشخصات حساب">
      <span className="avatar" aria-hidden>{user.firstName.slice(0, 1)}{user.lastName.slice(0, 1)}</span>
      <div>
        <h2><bdi>{user.firstName} {user.lastName}</bdi></h2>
        <p className="muted"><Mail size={16} aria-hidden /><bdi dir="ltr">{user.email}</bdi></p>
      </div>
      <div className="profile-roles">
        <h3>نقش‌های من</h3>
        {user.roles.length ? <RoleBadges assigned={user.roles} /> : "نقشی اختصاص داده نشده است."}
      </div>
    </section>
    <section className="profile-card" aria-labelledby="profile-access">
      <h2 id="profile-access"><ShieldCheck size={21} aria-hidden />دسترسی‌های من ({persianDigits(permissions.length)})</h2>
      {permissions.length ? <ul>{permissions.map(text => <li key={text}>{text}</li>)}</ul>
        : <p className="muted">هنوز دسترسی‌ای برای شما تعریف نشده است.</p>}
    </section>
  </div>;
}
