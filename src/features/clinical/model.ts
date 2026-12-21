export interface Admission {
  id: string; patientId: string; departmentId: string | null; status: number;
  admissionDate: string; dischargeDate: string | null; roomNumber: string | null; bedNumber: string | null;
}
export interface Department { id: string; name: string; code: string }
export interface MedicalRecord { id: string; reason: string; notes: string | null; createdAt: string }
export interface Workflow { admissionId: string; id: string; status: number; reason: string; requestedAt: string; completedAt?: string | null; fromDepartmentId?: string; toDepartmentId?: string }
export interface HistoryEntry { id: string; step: string; toStatus: string; performedAt: string }
export const admissionStates = ["پیش‌نویس", "فعال", "ترخیص‌شده"];
export const workflowStates = ["درخواست‌شده", "تأییدشده", "تکمیل‌شده", "ردشده"];
const departments: Record<string,string> = { EMERGENCY:"اورژانس", ICU:"مراقبت‌های ویژه", CARDIOLOGY:"قلب", GENERAL:"عمومی" };
export function departmentName(list: Department[], id?: string | null) {
  const item = list.find(entry => entry.id === id);
  return item ? departments[item.code] ?? item.name : "—";
}
