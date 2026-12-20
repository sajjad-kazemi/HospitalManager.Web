import { roles, type Role } from "@/lib/contracts";
import { roleLabels } from "@/lib/fa";
import { Badge, Checkbox } from "./primitives";

export function RoleBadges({ assigned }: { assigned: readonly Role[] }) {
  return assigned.length ? <div className="badge-list">{assigned.map(role => <Badge key={role} tone={role === "Admin" ? "accent" : "neutral"}>{roleLabels[role]}</Badge>)}</div>
    : <span className="muted">بدون نقش</span>;
}

export function RolePicker({ assigned, disabled, lockedRole }: { assigned: readonly Role[]; disabled?: boolean; lockedRole?: Role }) {
  return <fieldset className="role-picker" disabled={disabled}>
    <legend>نقش‌ها</legend>
    <div className="checkbox-list">{roles.map(role => <Checkbox key={role} name="roles" value={role}
      defaultChecked={assigned.includes(role)} disabled={role === lockedRole}>{roleLabels[role]}</Checkbox>)}</div>
  </fieldset>;
}
