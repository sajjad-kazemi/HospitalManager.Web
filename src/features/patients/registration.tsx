"use client";
import type { Patient } from "@/lib/contracts";
import { useRouter } from "next/navigation";
import { PersianDateField } from "@/components/ui/persian-date-field";
import { Input, Select } from "@/components/ui/primitives";
import { genderLabels, normalizeSearch } from "@/lib/fa";
import { ActionForm } from "@/features/clinical/action-form";
import { usePermissions } from "@/features/clinical/queries";

export function PatientForm({patient}:{patient?:Patient}) {
  const router=useRouter();
  const can=usePermissions();
  if (!can(patient ? "patients.edit" : "patients.create")) return null;
  return <ActionForm variant={patient?"outline":"primary"} label={patient ? "ویرایش" : "ثبت بیمار جدید"} description={patient && ("ویرایش مشخصات "+patient.firstName+" "+patient.lastName)} method={patient ? "PUT" : "POST"} path={patient ? "/patients/"+patient.id : "/patients"} payload={d=>({...Object.fromEntries(d),
    nationalCode:normalizeSearch(String(d.get("nationalCode"))),gender:Number(d.get("gender"))})}
    onSaved={patient ? undefined : id=>router.push("/patients/"+id)}>
    <Input id="first-name" label="نام" name="firstName" defaultValue={patient?.firstName} required maxLength={100}/>
    <Input id="last-name" label="نام خانوادگی" name="lastName" defaultValue={patient?.lastName} required maxLength={100}/>
    <Input id="national-code" label="کد ملی" name="nationalCode" defaultValue={patient?.nationalCode} required maxLength={20} dir="ltr"/>
    <PersianDateField id="birth" name="birthDate" initialValue={patient?.birthDate} label="تاریخ تولد" pastOnly required/>
    <Select label="جنسیت" name="gender" defaultValue={patient?.gender}>{genderLabels.map((s,i)=><option key={s} value={i}>{s}</option>)}</Select>
  </ActionForm>;
}
