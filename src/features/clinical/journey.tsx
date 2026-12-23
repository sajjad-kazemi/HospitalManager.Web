import { Check, ChevronLeft } from "lucide-react";
import { persianDigits } from "@/lib/fa";
import type { Progress } from "./queries";

export function stageLabel(item?: Progress) {
  if (!item) return "بدون پذیرش باز";
  if (item.transferId) return "در حال انتقال";
  if (item.dischargeId) return "در حال ترخیص";
  if (item.hasPendingRequest) return "در انتظار تعیین تکلیف";
  if (item.isActive) return "بستری";
  return item.hasMedicalRecord ? "در انتظار تخصیص بخش" : "نیاز به پروندهٔ پزشکی";
}

export function Journey({step,steps = ["ثبت بیمار","ایجاد پذیرش","پروندهٔ پزشکی","تخصیص بخش","بستری","ترخیص"]}:
  {step:number; steps?:string[]}) {
  return <ol className="journey" aria-label="مراحل فرایند">{steps.map((title,i)=>
    <li key={title} className={i<step?"done":""} aria-current={i===step?"step":undefined}>
      <span>{i<step ? <Check size={16} aria-label="انجام شد"/> : persianDigits(i+1)}</span>
      {title}{i<steps.length-1 && <ChevronLeft className="journey-arrow" size={16} aria-hidden/>}
    </li>)}</ol>;
}
