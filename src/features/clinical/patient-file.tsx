"use client";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/features/auth/providers";
import type { Page } from "@/lib/contracts";
import Link from "next/link";
import { ClipboardList, UserRound } from "lucide-react";
import { DataTable } from "@/components/ui/data-table";
import { Button, Input, PageHeader, State } from "@/components/ui/primitives";
import { formatDate, persianDigits } from "@/lib/fa";
import type { Patient } from "@/lib/contracts";
import { ActionForm } from "./action-form";
import { admissionStates, departmentName, type Admission, type Department } from "./model";
import { usePermissions, useRelatedList, useResource } from "./queries";

export function PatientFile({id}:{id:string}) {
  const patient=useResource<Patient>("/patients/"+id);
  const departments=useResource<Department[]>("/departments");
  const admissions=useRelatedList<Admission>("admissions","patientId",id);
  const can=usePermissions();
  const {request}=useAuth();
  const current=useQuery({queryKey:["clinical","open-admission",id],queryFn:async({signal})=>{
    const result=await request<Page<Admission>>("/admissions/search",{method:"POST",signal,body:JSON.stringify({
      pageSize:1,filters:[{col:"patientId",type:"equal",value:id},{col:"status",type:"notEqual",value:2}]
    })});
    return result.items[0]??null;
  }});
  if (!patient.data) return <State kind={patient.error?"error":"loading"} title={patient.error?.message ?? "در حال دریافت پرونده…"}
    action={patient.error && <Button onClick={()=>patient.refetch()}>تلاش دوباره</Button>}/>;
  return <div className="page-content clinical-page">
    <Link href="/patients">بازگشت به بیماران</Link>
    <PageHeader title={patient.data.firstName+" "+patient.data.lastName} icon={UserRound}
      description={"کد ملی "+persianDigits(patient.data.nationalCode)+" · متولد "+formatDate(patient.data.birthDate,true)}
      action={can("Receptionist") && current.isSuccess && !current.data && <ActionForm label="ایجاد پذیرش" path="/admissions"
        payload={d=>({patientId:id,roomNumber:d.get("roomNumber")||null,bedNumber:d.get("bedNumber")||null})}>
        <Input id="room" name="roomNumber" label="شماره اتاق (اختیاری)" maxLength={20}/>
        <Input id="bed" name="bedNumber" label="شماره تخت (اختیاری)" maxLength={20}/>
      </ActionForm>}/>
    {current.data && <p>پذیرش باز: <Link className="patient-link" href={"/admissions/"+current.data.id}>{admissionStates[current.data.status]} · مشاهدهٔ پذیرش فعلی</Link></p>}
    {current.error && <State kind="error" title="بررسی پذیرش باز انجام نشد" action={<Button onClick={()=>current.refetch()}>تلاش دوباره</Button>}/>}
    <DataTable {...admissions} title="سوابق پذیرش" description="برای مشاهدهٔ پرونده و ادامهٔ فرایند، پذیرش را باز کنید."
      icon={ClipboardList} emptyText="هنوز پذیرشی ثبت نشده است" rowKey={a=>a.id} columns={[
        {key:"date",header:"تاریخ پذیرش",cell:a=>formatDate(a.admissionDate)},
        {key:"department",header:"بخش",cell:a=>departmentName(departments.data??[],a.departmentId)},
        {key:"status",header:"وضعیت",cell:a=>admissionStates[a.status]},
        {key:"open",header:"پرونده",cell:a=><Link className="patient-link" href={"/admissions/"+a.id}>مشاهدهٔ پذیرش</Link>}]}/>
  </div>;
}
