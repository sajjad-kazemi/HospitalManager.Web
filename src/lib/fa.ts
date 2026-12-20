import type { Role } from "./contracts";
export const roleLabels: Record<Role, string> = {
  Admin: "مدیر سامانه", Receptionist: "پذیرش", Doctor: "پزشک", Nurse: "پرستار",
};
export const genderLabels = ["نامشخص", "مرد", "زن", "سایر"];
const digits = "۰۱۲۳۴۵۶۷۸۹";
export function persianDigits(value: string | number) {
  return String(value).replace(/[0-9]/g, digit => digits[Number(digit)]);
}
export function normalizeSearch(value: string) {
  return value.trim().replace(/[۰-۹]/g, digit => String(digits.indexOf(digit)))
    .replace(/[٠-٩]/g, digit => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)));
}
export function formatDate(value: string, dateOnly = false) {
  const date = new Date(dateOnly ? value + "T00:00:00Z" : value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
    year: "numeric", month: "2-digit", day: "2-digit",
    timeZone: dateOnly ? "UTC" : "Asia/Tehran",
  }).format(date);
}
