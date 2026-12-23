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
import { Journey, stageLabel } from "./journey";
import { useProgress, usePermissions, useResource } from "./queries";
import { RequestAction, WorkflowList } from "./workflows";

export function AdmissionFile({id}:{id:string}) {
  const can=usePermissions();
  const path="/admissions/"+id;
  const admission=useResource<Admission>(path);
  const departments=useResource<Department[]>("/departments",can("departments.read"));
  const [view,setView]=useState("history");
  const a=admission.data;
  const progress=useProgress(a && a.status!==2 ? [a.patientId] : []);
  const item=progress.data?.find(row=>row.admissionId===id);
  const patient=useResource<Patient>("/patients/"+a?.patientId,Boolean(a) && can("patients.read"));
  if (!a) {
    const error=admission.error??departments.error??patient.error;
    return <State kind={error?"error":"loading"} title={error?.message??"در حال دریافت پذیرش…"}
      action={error && <Button onClick={()=>{admission.refetch();}}>تلاش دوباره</Button>}/>;
  }
  const list=departments.data??[];
  const sections=[{id:"history",label:"تاریخچه"},{id:"records",label:"پروندهٔ پزشکی",allowed:can("records.read")},
    {id:"transfers",label:"انتقال",allowed:can("transfers.read")},{id:"discharges",label:"ترخیص",allowed:can("discharges.read")}].filter(section=>section.allowed!==false);
  return <div className="page-content clinical-page">
    {can("patients.read") && <Link href={"/patients/"+a.patientId}>بازگشت به پروندهٔ بیمار</Link>}
    <PageHeader title="پروندهٔ پذیرش" icon={ClipboardPlus} description={[patient.data && patient.data.firstName+" "+patient.data.lastName,admissionStates[a.status],formatDate(a.admissionDate),
      departmentName(list,a.departmentId),a.roomNumber && "اتاق "+a.roomNumber,a.bedNumber && "تخت "+a.bedNumber,
      a.dischargeDate && "ترخیص "+formatDate(a.dischargeDate)].filter(Boolean).join(" · ")}
      />
    <section className="care-card">
      {a.status===2 ? <><Journey step={6}/><div className="care-action">بیمار ترخیص شده است. سوابق این پذیرش را می‌توانید در پایین صفحه ببینید.</div></> :
        !item ? <div className="care-action">{progress.isPending?"در حال بررسی مرحلهٔ پذیرش…":"وضعیت پذیرش نیاز به به‌روزرسانی دارد."}
          {!progress.isPending && <Button onClick={()=>{admission.refetch();progress.refetch();}}>به‌روزرسانی</Button>}</div> :
        <><Journey step={item.dischargeId?5:item.isActive?4:item.hasMedicalRecord?3:2}/>
        <div className="care-action">
          <div><strong>{stageLabel(item)}</strong>
          <p>{!item.isActive ? item.hasMedicalRecord ? "پرونده ثبت شده است. با انتخاب بخش، پذیرش فعال می‌شود." : "برای فعال‌سازی پذیرش، ابتدا علت مراجعه را ثبت کنید." :
            item.hasPendingRequest ? "پیش از درخواست جدید، درخواست باز باید تعیین تکلیف شود." :
            "در صورت نیاز بخش بیمار را تغییر دهید یا فرایند ترخیص را آغاز کنید."}</p></div>
          <div className="care-buttons">
          {!item.isActive && !item.hasMedicalRecord && (can("records.create") ? <RecordForm path={path}/> : <span>در انتظار کاربر مجاز به ثبت پرونده</span>)}
          {!item.isActive && item.hasMedicalRecord && can("records.create") && !can("records.read") && <RecordForm path={path}/>}
          {!item.isActive && item.hasMedicalRecord && (can("admissions.assign") ? <ActionForm label="تخصیص بخش" path={path+"/assign-department"}
        description="پیش از فعال‌سازی پذیرش، پروندهٔ پزشکی باید ثبت شده باشد." payload={data=>({departmentId:data.get("departmentId")})}>
        {can("departments.read") ? <Select label="بخش بیمارستان" name="departmentId" required defaultValue=""><option value="" disabled>انتخاب کنید</option>
          {list.map(d=><option key={d.id} value={d.id}>{departmentName(list,d.id)}</option>)}</Select> : <Input id="department-id" name="departmentId" label="شناسهٔ بخش" required/>}
      </ActionForm> : <span>در انتظار کاربر مجاز به تخصیص بخش</span>)}
          {item.transferId && <Link className="button button-primary" href={"/transfers/"+item.transferId}>پیگیری انتقال</Link>}
          {item.dischargeId && <Link className="button button-primary" href={"/discharges/"+item.dischargeId}>پیگیری ترخیص</Link>}
          {item.isActive && !item.hasPendingRequest && <>
            {can("transfers.request") && <RequestAction kind="transfers" admission={a} departments={list}/>}
            {can("discharges.request") && <RequestAction kind="discharges" admission={a} departments={list}/>}
            {!can("transfers.request","discharges.request") && <span>دسترسی ثبت درخواست ندارید.</span>}
          </>}
          </div>
        </div></>}
    </section>
    <nav className="clinical-nav" aria-label="بخش‌های پذیرش">{sections.map(section=><Button key={section.id}
      variant={view===section.id?"primary":"outline"} aria-pressed={view===section.id} onClick={()=>setView(section.id)}>{section.label}</Button>)}</nav>
    {view==="history" && <History path={path}/>}
    {view==="records" && can("records.read") && <Records path={path} allowAdd={a.status===0 && !!item?.hasMedicalRecord && can("records.create")}/>}
    {view==="transfers" && can("transfers.read") && <WorkflowList key="transfer" kind="transfers" admission={a} departments={list}/>}
    {view==="discharges" && can("discharges.read") && <WorkflowList key="discharge" kind="discharges" admission={a} departments={list}/>}
  </div>;
}

function RecordForm({path}:{path:string}) {
  return <ActionForm label="ثبت پروندهٔ پزشکی" path={path+"/medical-records"} payload={data=>({reason:data.get("reason"),notes:data.get("notes")||null})}>
      <Input id="reason" label="علت مراجعه" name="reason" required maxLength={1000}/>
      <Input id="notes" label="یادداشت پزشک" name="notes" maxLength={4000}/>
    </ActionForm>;
}

function Records({path,allowAdd}:{path:string;allowAdd:boolean}) {
  const url=path+"/medical-records";
  const can=usePermissions();
  const records=useResource<MedicalRecord[]>(url,can("records.read"));
  const [selected,setSelected]=useState<string|null>(null);
  const detail=useResource<MedicalRecord>(url+"/"+selected,Boolean(selected));
  return <><DataTable toolbar={allowAdd && <RecordForm path={path}/>} title="پروندهٔ پزشکی" description="علت مراجعه و یادداشت‌های ثبت‌شده توسط پزشک" icon={FileText}
    rows={records.data??[]} rowKey={r=>r.id} loading={can("records.read") && records.isPending} error={records.error?.message} onRetry={()=>records.refetch()}
    columns={[{key:"date",header:"تاریخ",cell:r=>formatDate(r.createdAt)},{key:"reason",header:"علت مراجعه",cell:r=>r.reason},
      {key:"details",header:"جزئیات",cell:r=><Button variant="ghost" onClick={()=>setSelected(r.id)}>مشاهدهٔ رکورد</Button>}]} emptyText="هنوز پروندهٔ پزشکی ثبت نشده است"
    />
    {selected && <Dialog title="جزئیات رکورد پزشکی" onClose={()=>setSelected(null)}>
      {detail.data ? <><h3>علت مراجعه</h3><p>{detail.data.reason}</p><h3>یادداشت پزشک</h3>
        <p style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{detail.data.notes??"یادداشتی ثبت نشده است."}</p></>
        : <State kind={detail.error?"error":"loading"} title={detail.error?.message??"در حال دریافت رکورد…"}
          action={detail.error && <Button onClick={()=>detail.refetch()}>تلاش دوباره</Button>}/>}
    </Dialog>}</>;
}
