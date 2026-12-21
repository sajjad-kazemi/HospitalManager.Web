"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Ambulance, Building2, ClipboardList, DoorOpen, ChevronLeft, ClipboardPlus, LayoutList, LogOut, Menu, RefreshCw, ShieldCheck } from "lucide-react";
import { Brand } from "@/components/layout/brand";
import { Login } from "@/features/auth/login";
import { useAuth } from "@/features/auth/providers";
import type { MenuLink } from "@/lib/contracts";
import { roleLabels } from "@/lib/fa";
import { Button, Notice } from "@/components/ui/primitives";

const destinations = {
  "/admissions": { title: "پذیرش‌ها", icon: ClipboardList },
  "/transfers": { title: "انتقال‌ها", icon: Ambulance },
  "/discharges": { title: "ترخیص‌ها", icon: DoorOpen },
  "/departments": { title: "بخش‌های بیمارستان", icon: Building2 },
  "/patients": { title: "بیماران", icon: ClipboardPlus },
  "/admin/users": { title: "مدیریت کاربران", icon: ShieldCheck },
  "/admin/menu": { title: "مدیریت منو", icon: LayoutList },
};

export function Workspace({ children }: { children: React.ReactNode }) {
  const { session } = useAuth();
  return session ? <SignedInWorkspace>{children}</SignedInWorkspace> : <Login />;
}

function SignedInWorkspace({ children }: { children: React.ReactNode }) {
  const { session, logout, request } = useAuth();
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const menu = useQuery({ queryKey: ["menu"], queryFn: ({ signal }) => request<MenuLink[]>("/menu", { signal }) });
  if (!session) return null;
  const { user } = session;
  const links = menu.data ?? (user.roles.includes("Admin") ? [{ id: "menu", title: "مدیریت منو", path: "/admin/menu" }] : []);
  const active = links.find(link => pathname === link.path);
  const routeTitle = destinations[pathname as keyof typeof destinations]?.title;

  return <div className="workspace">
    <a className="skip-link" href="#main-content">رفتن به محتوای اصلی</a>
    <header className="topbar">
      <div className="topbar-location">
        <Button className="menu-toggle" variant="outline" size="icon" icon={Menu} aria-label="منو"
          aria-controls="workspace-menu" aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)} />
        <span>سامانه بیمارستان</span>
        {routeTitle && <><ChevronLeft size={15} aria-hidden /><strong>{routeTitle}</strong></>}
      </div>
      <Button variant="ghost" icon={LogOut} onClick={logout}>خروج</Button>
    </header>
    <aside id="workspace-menu" className={`sidebar${menuOpen ? " is-open" : ""}`}>
      <Brand eager />
      <nav className="workspace-links" aria-label="منوی سامانه">
        {links.map(link => {
          const Icon = destinations[link.path as keyof typeof destinations]?.icon ?? LayoutList;
          return <Link key={link.id} href={link.path} className="workspace-link" aria-current={active?.id === link.id ? "page" : undefined}
            onClick={() => setMenuOpen(false)}>
            <Icon size={20} aria-hidden /><span>{link.title}</span>
            {active?.id === link.id && <ChevronLeft size={17} aria-hidden />}
          </Link>;
        })}
        {menu.isPending && <p className="muted sidebar-message" role="status">در حال دریافت منو…</p>}
        {menu.isError && <Notice action={<Button variant="ghost" size="icon" aria-label="تلاش دوباره" icon={RefreshCw} onClick={() => menu.refetch()} />}>
          بارگذاری منو انجام نشد.
        </Notice>}
      </nav>
      <div className="sidebar-bottom">
        <span className="avatar" aria-hidden>{user.firstName.slice(0, 1)}{user.lastName.slice(0, 1)}</span>
        <div><strong>{user.firstName} {user.lastName}</strong><small>{user.roles.map(role => roleLabels[role] ?? role).join("، ")}</small></div>
      </div>
    </aside>
    <main id="main-content" tabIndex={-1}>{children}</main>
  </div>;
}
