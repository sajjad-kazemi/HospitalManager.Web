"use client";
import { Timeline } from "./timeline";
import { PatientForm } from "@/features/patients/registration";
import { Journey, stageLabel } from "./journey";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ClipboardList, UserRound } from "lucide-react";
import { DataTable } from "@/components/ui/data-table";
import { Button, Input, PageHeader, State } from "@/components/ui/primitives";
import { formatDate, genderLabels, persianDigits } from "@/lib/fa";
import type { Patient } from "@/lib/contracts";
import { ActionForm } from "./action-form";
import { admissionStates, departmentName, type Admission, type Department } from "./model";
import { useProgress, usePermissions, useRelatedList, useResource } from "./queries";

export function PatientFile({id}:{id:string}) {
  const can=usePermissions();
  const patient=useResource<Patient>("/patients/"+id);
  const departments=useResource<Department[]>("/departments",can("departments.read"));
  const admissions=useRelatedList<Admission>("admissions","patientId",id,can("admissions.read"));
  const router=useRouter();
  const current=useProgress([id]);
  const open=current.data?.[0];
  if (!patient.data) return <State kind={patient.error?"error":"loading"} title={patient.error?.message ?? "در حال دریافت پرونده…"}
    action={patient.error && <Button onClick={()=>patient.refetch()}>تلاش دوباره</Button>}/>;
  return <div className="page-content clinical-page">
    <Link href="/patients">بازگشت به بیماران</Link>
    <PageHeader title={patient.data.firstName+" "+patient.data.lastName} icon={UserRound}
      description={"کد ملی "+persianDigits(patient.data.nationalCode)+" · متولد "+formatDate(patient.data.birthDate,true)+" · "+genderLabels[patient.data.gender]+" · تاریخ ثبت "+formatDate(patient.data.createdAt)}
      action={<div className="care-buttons"><PatientForm patient={patient.data}/>{can("admissions.create") && (!can("admissions.read") || (current.isSuccess && !open)) && <ActionForm label="ایجاد پذیرش" path="/admissions" onSaved={can("admissions.read") ? admissionId=>router.push("/admissions/"+admissionId) : undefined}
        payload={d=>({patientId:id,roomNumber:d.get("roomNumber")||null,bedNumber:d.get("bedNumber")||null})}>
        <Input id="room" name="roomNumber" label="شماره اتاق (اختیاری)" maxLength={20}/>
        <Input id="bed" name="bedNumber" label="شماره تخت (اختیاری)" maxLength={20}/>
      </ActionForm>}</div>}/>
    {current.isSuccess && <section className="care-card">
      <Journey step={!open?1:open.dischargeId?5:open.isActive?4:open.hasMedicalRecord?3:2}/>
      <div className="care-action"><strong>{open?stageLabel(open):can("admissions.create")?"برای شروع بستری، «ایجاد پذیرش» را بزنید.":"بیمار پذیرش باز ندارد."}</strong>
      {open && <Link className="button button-primary" href={"/admissions/"+open.admissionId}>ادامهٔ فرایند بستری</Link>}</div>
    </section>}
    {current.error && <State kind="error" title="بررسی پذیرش باز انجام نشد" action={<Button onClick={()=>current.refetch()}>تلاش دوباره</Button>}/>}
    <Timeline key={id} id={id}/>
    {can("admissions.read") && <DataTable {...admissions} title="سوابق پذیرش" description="برای مشاهدهٔ پرونده و ادامهٔ فرایند، پذیرش را باز کنید."
      icon={ClipboardList} emptyText="هنوز پذیرشی ثبت نشده است" rowKey={a=>a.id} columns={[
        {key:"date",header:"تاریخ پذیرش",cell:a=>formatDate(a.admissionDate)},
        {key:"department",header:"بخش",cell:a=>departmentName(departments.data??[],a.departmentId)},
        {key:"status",header:"وضعیت",cell:a=>admissionStates[a.status]},
        {key:"open",header:"پرونده",cell:a=><Link className="patient-link" href={"/admissions/"+a.id}>مشاهدهٔ پذیرش</Link>}]}/> }
  </div>;
}
