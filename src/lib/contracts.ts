export type Role = "Admin" | "Receptionist" | "Doctor" | "Nurse";
export const roles: readonly Role[] = ["Admin", "Receptionist", "Doctor", "Nurse"];
export interface MenuLink { id: string; title: string; path: string }
export interface MenuDestination { id: string; path: string }
export interface MenuItem extends MenuLink {
  sortOrder: number; isVisible: boolean; roles: Role[]; version: string; isProtected: boolean;
}
export interface Employee {
  id: string; firstName: string; lastName: string; email: string; roles: Role[];
  createdAt: string; isActive: boolean; version: string;
}
export interface CurrentUser {
  permissions: string[];
  userId: string; email: string; firstName: string; lastName: string; roles: Role[];
}
export interface LoginResult { accessToken: string; expiresAt: string }
export interface Patient {
  id: string; firstName: string; lastName: string; nationalCode: string;
  birthDate: string; gender: number; createdAt: string;
}
export interface Page<T> {
  items: T[]; pageNumber: number; pageSize: number; totalCount: number; totalPages: number;
}
export interface Filter {
  col: string;
  type: "equal" | "notEqual" | "contains" | "startsWith" | "endsWith" | "greaterThan" | "greaterThanOrEqual" | "lessThan" | "lessThanOrEqual";
  value: string | number | boolean;
}
export interface ListRequest { columnFilters?:Filter[]; sort?:{col:string;direction:string}[]; pageNumber: number; pageSize: number; match: "and" | "or"; filters: Filter[] }
