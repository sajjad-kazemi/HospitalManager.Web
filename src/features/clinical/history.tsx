import { History as HistoryIcon } from "lucide-react";
import { DataTable } from "@/components/ui/data-table";
import { formatDate } from "@/lib/fa";
import type { HistoryEntry } from "./model";
import { useResource } from "./queries";

export const steps:Record<string,string> = {
  RegisterPatient:"ثبت بیمار",
  CreateAdmission:"ایجاد پذیرش",CreateMedicalRecord:"ثبت پروندهٔ پزشکی",AssignDepartment:"تخصیص بخش",
  RequestTransfer:"درخواست انتقال",ApproveTransfer:"تأیید انتقال",RejectTransfer:"رد انتقال",CompleteTransfer:"تکمیل انتقال",
  RequestDischarge:"درخواست ترخیص",ApproveDischarge:"تأیید ترخیص",RejectDischarge:"رد ترخیص",CompleteDischarge:"تکمیل ترخیص",
};
const statuses:Record<string,string> = {Draft:"پیش‌نویس",Active:"فعال",Discharged:"ترخیص‌شده",Requested:"درخواست‌شده",
  Approved:"تأییدشده",Rejected:"ردشده",Completed:"تکمیل‌شده"};
export function History({path}:{path:string}) {
  const result=useResource<HistoryEntry[]>(path+"/history");
  return <DataTable tableId="history" title="تاریخچهٔ فرایند" description="مراحل ثبت‌شده به ترتیب وقوع" icon={HistoryIcon}
    columns={[{key:"date",cell:h=>formatDate(h.performedAt)},{key:"step",value:h=>steps[h.step]??h.step,cell:h=>steps[h.step]??h.step},
      {key:"status",value:h=>statuses[h.toStatus]??h.toStatus,cell:h=>statuses[h.toStatus]??h.toStatus}]}
    rows={result.data??[]} rowKey={h=>h.id} loading={result.isPending} error={result.error?.message}
    onRetry={()=>result.refetch()} emptyText="هنوز رویدادی ثبت نشده است"/>;
}
