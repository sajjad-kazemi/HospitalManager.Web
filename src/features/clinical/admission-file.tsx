"use client";
import { useState } from "react";
import Link from "next/link";
import { ClipboardPlus, FileText } from "lucide-react";
import { DataTable } from "@/components/ui/data-table";
import { Button, Input, PageHeader, Select, State } from "@/components/ui/primitives";
import { formatDate } from "@/lib/fa";
import { ActionForm } from "./action-form";
import type { Patient } from "@/lib/contracts";
import { Dialog } from "@/components/ui/dialog";
import { History } from "./history";
import { admissionStates, departmentName, type Admission, type Department, type MedicalRecord } from "./model";
import { usePermissions, useResource } from "./queries";
import { WorkflowList } from "./workflows";

export function AdmissionFile({id}:{id:string}) {
  const path="/admissions/"+id;
  const admission=useResource<Admission>(path);
  const departments=useResource<Department[]>("/departments");
  const can=usePermissions();
  const [view,setView]=useState("history");
  const a=admission.data;
  const patient=useResource<Patient>("/patients/"+a?.patientId,Boolean(a));
  if (!a || !departments.data || !patient.data) {
    const error=admission.error??departments.error??patient.error;
    return <State kind={error?"error":"loading"} title={error?.message??"در حال دریافت پذیرش…"}
      action={error && <Button onClick={()=>{admission.refetch();departments.refetch();if(a)patient.refetch();}}>تلاش دوباره</Button>}/>;
  }
  const list=departments.data;
  const sections=[{id:"history",label:"تاریخچه"},{id:"records",label:"پروندهٔ پزشکی",allowed:can("Doctor")},
    {id:"transfers",label:"انتقال",allowed:can("Nurse","Doctor")},{id:"discharges",label:"ترخیص"}].filter(section=>section.allowed!==false);
  return <div className="page-content clinical-page">
    <Link href={"/patients/"+a.patientId}>بازگشت به پروندهٔ بیمار</Link>
    <PageHeader title="پروندهٔ پذیرش" icon={ClipboardPlus} description={[patient.data.firstName+" "+patient.data.lastName,admissionStates[a.status],formatDate(a.admissionDate),
      departmentName(list,a.departmentId),a.roomNumber && "اتاق "+a.roomNumber,a.bedNumber && "تخت "+a.bedNumber,
      a.dischargeDate && "ترخیص "+formatDate(a.dischargeDate)].filter(Boolean).join(" · ")}
      action={a.status===0 && can("Receptionist") && <ActionForm label="تخصیص بخش" path={path+"/assign-department"}
        description="پیش از فعال‌سازی پذیرش، پروندهٔ پزشکی باید ثبت شده باشد." payload={data=>({departmentId:data.get("departmentId")})}>
        <Select label="بخش بیمارستان" name="departmentId" required defaultValue=""><option value="" disabled>انتخاب کنید</option>
          {list.map(d=><option key={d.id} value={d.id}>{departmentName(list,d.id)}</option>)}</Select>
      </ActionForm>}/>
    <p>{a.status===0?"مرحلهٔ بعد: ثبت پروندهٔ پزشکی توسط پزشک، سپس تخصیص بخش توسط پذیرش‌گر.":a.status===1?"برای پیگیری درخواست‌های بیمار، بخش انتقال یا ترخیص را باز کنید.":"این پذیرش پایان یافته است."}</p>
    <nav className="clinical-nav" aria-label="بخش‌های پذیرش">{sections.map(section=><Button key={section.id}
      variant={view===section.id?"primary":"outline"} aria-pressed={view===section.id} onClick={()=>setView(section.id)}>{section.label}</Button>)}</nav>
    {view==="history" && <History path={path}/>}
    {view==="records" && can("Doctor") && <Records path={path} draft={a.status===0}/>}
    {view==="transfers" && can("Doctor","Nurse") && <WorkflowList key="transfer" kind="transfers" admission={a} departments={list}/>}
    {view==="discharges" && <WorkflowList key="discharge" kind="discharges" admission={a} departments={list}/>}
  </div>;
}

function Records({path,draft}:{path:string;draft:boolean}) {
  const url=path+"/medical-records";
  const records=useResource<MedicalRecord[]>(url);
  const [selected,setSelected]=useState<string|null>(null);
  const detail=useResource<MedicalRecord>(url+"/"+selected,Boolean(selected));
  return <><DataTable title="پروندهٔ پزشکی" description="علت مراجعه و یادداشت‌های ثبت‌شده توسط پزشک" icon={FileText}
    rows={records.data??[]} rowKey={r=>r.id} loading={records.isPending} error={records.error?.message} onRetry={()=>records.refetch()}
    columns={[{key:"date",header:"تاریخ",cell:r=>formatDate(r.createdAt)},{key:"reason",header:"علت مراجعه",cell:r=>r.reason},
      {key:"details",header:"جزئیات",cell:r=><Button variant="ghost" onClick={()=>setSelected(r.id)}>مشاهدهٔ رکورد</Button>}]} emptyText="هنوز پروندهٔ پزشکی ثبت نشده است"
    toolbar={draft && <ActionForm label="ثبت پروندهٔ پزشکی" path={url} payload={data=>({reason:data.get("reason"),notes:data.get("notes")||null})}>
      <Input id="reason" label="علت مراجعه" name="reason" required maxLength={1000}/>
      <Input id="notes" label="یادداشت پزشک" name="notes" maxLength={4000}/>
    </ActionForm>}/>
    {selected && <Dialog title="جزئیات رکورد پزشکی" onClose={()=>setSelected(null)}>
      {detail.data ? <><h3>علت مراجعه</h3><p>{detail.data.reason}</p><h3>یادداشت پزشک</h3>
        <p style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{detail.data.notes??"یادداشتی ثبت نشده است."}</p></>
        : <State kind={detail.error?"error":"loading"} title={detail.error?.message??"در حال دریافت رکورد…"}
          action={detail.error && <Button onClick={()=>detail.refetch()}>تلاش دوباره</Button>}/>}
    </Dialog>}</>;
}
