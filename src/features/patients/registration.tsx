"use client";
import { useRouter } from "next/navigation";
import { Input, Select } from "@/components/ui/primitives";
import { genderLabels, normalizeSearch } from "@/lib/fa";
import { ActionForm } from "@/features/clinical/action-form";
import { usePermissions } from "@/features/clinical/queries";

export function Registration() {
  const router=useRouter();
  const can=usePermissions();
  if (!can("Receptionist")) return null;
  return <ActionForm label="ثبت بیمار" path="/patients" payload={d=>({...Object.fromEntries(d),
    nationalCode:normalizeSearch(String(d.get("nationalCode"))),gender:Number(d.get("gender"))})}
    onSaved={id=>router.push("/patients/"+id)}>
    <Input id="first-name" label="نام" name="firstName" required maxLength={100}/>
    <Input id="last-name" label="نام خانوادگی" name="lastName" required maxLength={100}/>
    <Input id="national-code" label="کد ملی" name="nationalCode" required maxLength={20} dir="ltr"/>
    <Input id="birth" label="تاریخ تولد (میلادی)" type="date" name="birthDate" max={new Date().toISOString().slice(0,10)} required/>
    <Select label="جنسیت" name="gender">{genderLabels.map((s,i)=><option key={s} value={i}>{s}</option>)}</Select>
  </ActionForm>;
}
