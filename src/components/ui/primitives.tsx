import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, RefAttributes, SelectHTMLAttributes } from "react";
import { AlertCircle, CheckCircle2, Inbox, LoaderCircle, Search, type LucideIcon } from "lucide-react";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "outline" | "ghost" | "danger";
  size?: "normal" | "small" | "icon";
  icon?: LucideIcon;
  pending?: boolean;
};

export function Button({ variant = "primary", size = "normal", icon: Icon, pending, disabled, className = "", type = "button", children, ...props }: ButtonProps) {
  return <button type={type} className={`button button-${variant} button-${size} ${className}`}
    disabled={disabled || pending} aria-busy={pending || undefined} {...props}>
    {pending ? <LoaderCircle className="spinner" size={17} aria-hidden /> : Icon && <Icon size={17} aria-hidden />}
    {children}
  </button>;
}

export function PageHeader({ title, description, icon: Icon, action, aside, featured }: {
  title: string; description: string; icon: LucideIcon; action?: ReactNode; aside?: ReactNode; featured?: boolean;
}) {
  return <header className={`page-heading${featured ? " page-heading-featured" : ""}`}>
    <div className="page-heading-copy">
      <span className="page-heading-icon"><Icon size={23} aria-hidden /></span>
      <div><h1>{title}</h1><p>{description}</p></div>
    </div>
    {aside && <div className="page-heading-aside">{aside}</div>}
    {action}
  </header>;
}

export function Notice({ children, tone = "error", action }: { children: ReactNode; tone?: "error" | "success" | "info"; action?: ReactNode }) {
  const Icon = tone === "success" ? CheckCircle2 : AlertCircle;
  return <div className={`notice notice-${tone}`} role={tone === "error" ? "alert" : "status"}>
    <Icon size={19} aria-hidden /><div>{children}</div>{action}
  </div>;
}

export function Badge({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "success" | "warning" | "accent" }) {
  return <span className={`badge badge-${tone}`}>{children}</span>;
}

export function StatusBadge({ active, activeLabel, inactiveLabel }: { active: boolean; activeLabel: string; inactiveLabel: string }) {
  return <Badge tone={active ? "success" : "neutral"}><i aria-hidden />{active ? activeLabel : inactiveLabel}</Badge>;
}

export function State({ title, description, action, kind = "empty" }: {
  title: string; description?: string; action?: ReactNode; kind?: "empty" | "error" | "loading";
}) {
  const Icon = kind === "loading" ? LoaderCircle : kind === "error" ? AlertCircle : Inbox;
  return <div className={`state state-${kind}`} role={kind === "error" ? "alert" : "status"}>
    <span className="state-icon"><Icon size={24} className={kind === "loading" ? "spinner" : undefined} aria-hidden /></span>
    <div><strong>{title}</strong>{description && <p>{description}</p>}</div>
    {action}
  </div>;
}

export function Input({ label, icon: Icon, controlAction, className = "", ...props }: InputHTMLAttributes<HTMLInputElement> & RefAttributes<HTMLInputElement> & {
  label: string; icon?: LucideIcon; controlAction?: ReactNode;
}) {
  return <div className={`field ${className}`}>
    <label className="field-label" htmlFor={props.id}>{label}</label>
    <div className={`field-control${Icon ? " field-with-icon" : ""}${controlAction ? " field-with-action" : ""}`}>
      {Icon && <Icon size={17} aria-hidden />}
      <input {...props} />
      {controlAction}
    </div>
  </div>;
}

export function Select({ label, children, className = "", ...props }: SelectHTMLAttributes<HTMLSelectElement> & { label: string }) {
  return <label className={`field ${className}`}><span className="field-label">{label}</span><select {...props}>{children}</select></label>;
}

export function SearchInput(props: InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return <Input type="search" dir="auto" autoComplete="off" spellCheck={false} icon={Search} className="search-field" {...props} />;
}

export function Checkbox({ children, ...props }: Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "children"> & { children: ReactNode }) {
  return <label className="checkbox"><input type="checkbox" {...props} /><span>{children}</span></label>;
}
