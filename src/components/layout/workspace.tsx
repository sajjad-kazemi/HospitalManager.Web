"use client";
import { ThemeSwitch } from "@/components/layout/theme-switch";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { UserRound, LayoutDashboard, Ambulance, Building2, ClipboardList, DoorOpen, ChevronLeft, ClipboardPlus, LayoutList, LogOut, Menu, RefreshCw, ShieldCheck } from "lucide-react";
import { Brand } from "@/components/layout/brand";
import { Login } from "@/features/auth/login";
import { useAuth } from "@/features/auth/providers";
import type { MenuLink } from "@/lib/contracts";
import { roleLabels } from "@/lib/fa";
import { Button, Notice } from "@/components/ui/primitives";

const destinations = {
  "/profile": { title: "پروفایل من", icon: UserRound },
  "/workspace": {title:"کارتابل من",icon:LayoutDashboard},
  "/admin/permissions": { title: "مدیریت دسترسی‌ها", icon: ShieldCheck },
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
  return session ? <SignedInWorkspace key={[...session.user.permissions].sort().join(",")}>{children}</SignedInWorkspace> : <Login />;
}

function SignedInWorkspace({ children }: { children: React.ReactNode }) {
  const { session, logout, request } = useAuth();
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const menu = useQuery({ queryKey: ["menu"], queryFn: ({ signal }) => request<MenuLink[]>("/menu", { signal }) });
  if (!session) return null;
  const { user } = session;
  const links = menu.data ?? (user.roles.includes("Admin") ? [{ id: "menu", title: "مدیریت منو", path: "/admin/menu" }] : []);
  const route = Object.keys(destinations).find(path => pathname === path || pathname.startsWith(path + "/"));
  const access: Record<string, string> = { "/patients": "patients.read", "/departments": "departments.read",
    "/transfers": "transfers.read", "/discharges": "discharges.read", "/admissions": "admissions.read",
    "/admin/menu": "menu.manage", "/admin/users": "employees.read" };
  const allowed = route === "/workspace" || route === "/profile" || (route === "/admin/permissions" ? user.roles.includes("Admin") : !!route && user.permissions.includes(access[route]));
  const routeTitle = destinations[route as keyof typeof destinations]?.title;

  return <div className="workspace">
    <a className="skip-link" href="#main-content">رفتن به محتوای اصلی</a>
    <header className="topbar">
      <div className="topbar-location">
        <Button className="menu-toggle" variant="outline" size="icon" icon={Menu} aria-label="منو"
          aria-controls="workspace-menu" aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)} />
        <span>سامانه بیمارستان</span>
        {routeTitle && <><ChevronLeft size={15} aria-hidden /><strong>{routeTitle}</strong></>}
      </div>
      <div className="topbar-actions"><ThemeSwitch /><Button variant="ghost" icon={LogOut} onClick={logout}>خروج</Button></div>
    </header>
    <aside id="workspace-menu" className={`sidebar${menuOpen ? " is-open" : ""}`}>
      <Brand eager />
      <nav className="workspace-links" aria-label="منوی سامانه">
        {[{id:"workspace",path:"/workspace",title:"کارتابل من"},...links].map(link => {
          const Icon = destinations[link.path as keyof typeof destinations]?.icon ?? LayoutList;
          return <Link key={link.id} href={link.path} className="workspace-link" aria-current={route === link.path ? "page" : undefined}
            onClick={() => setMenuOpen(false)}>
            <Icon size={20} aria-hidden /><span>{link.title}</span>
            {route === link.path && <ChevronLeft size={17} aria-hidden />}
          </Link>;
        })}
        {menu.isPending && <p className="muted sidebar-message" role="status">در حال دریافت منو…</p>}
        {menu.isError && <Notice action={<Button variant="ghost" size="icon" aria-label="تلاش دوباره" icon={RefreshCw} onClick={() => menu.refetch()} />}>
          بارگذاری منو انجام نشد.
        </Notice>}
      </nav>
      <Link className="sidebar-bottom" href="/profile" onClick={() => setMenuOpen(false)}
        aria-current={route === "/profile" ? "page" : undefined} title="مشاهدهٔ پروفایل من">
        <span className="avatar" aria-hidden>{user.firstName.slice(0, 1)}{user.lastName.slice(0, 1)}</span>
        <div><strong>{user.firstName} {user.lastName}</strong><small>{user.roles.map(role => roleLabels[role] ?? role).join("، ")}</small></div>
        <ChevronLeft size={17} aria-hidden />
        <span className="sr-only">پروفایل من</span>
      </Link>
    </aside>
    <main id="main-content" tabIndex={-1}>{allowed ? children : <Notice>برای مشاهدهٔ این صفحه دسترسی ندارید. از منوی سامانه یک بخش مجاز را انتخاب کنید.</Notice>}</main>
  </div>;
}
