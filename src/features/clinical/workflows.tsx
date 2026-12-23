import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Ambulance, DoorOpen } from "lucide-react";
import { DataTable, type Column } from "@/components/ui/data-table";
import { Dialog } from "@/components/ui/dialog";
import { Button, Input, Select } from "@/components/ui/primitives";
import { formatDate } from "@/lib/fa";
import { ActionForm } from "./action-form";
import { History } from "./history";
import { departmentName, workflowStates, type Admission, type Department, type Workflow } from "./model";
import { useRelatedList, usePermissions } from "./queries";

export function WorkflowList({kind,admission,departments}:{kind:"transfers"|"discharges";admission:Admission;departments:Department[]}) {
  const transfer=kind==="transfers";
  const label=transfer?"انتقال":"ترخیص";
  const can=usePermissions();
  const result=useRelatedList<Workflow>(kind,"admissionId",admission.id,can(kind+".read"));
  const [history,setHistory]=useState<string|null>(null);
  const columns:Column<Workflow>[]=[
    {key:"date",header:"تاریخ درخواست",cell:w=>formatDate(w.requestedAt)},
    {key:"reason",header:"علت",cell:w=>w.reason},
    {key:"status",header:"وضعیت",cell:w=>workflowStates[w.status]},
  ];
  if(transfer) columns.push({key:"route",header:"از بخش / به بخش",cell:w=>
    departmentName(departments,w.fromDepartmentId)+" / "+departmentName(departments,w.toDepartmentId)});
  columns.push({key:"actions",header:"عملیات",cell:w=>{
    const base="/"+kind+"/"+w.id;
    return <div className="table-actions">
      <Button variant="ghost" size="small" onClick={()=>setHistory(base)}>تاریخچه</Button>
      <Link className="patient-link" href={base}>جزئیات {label}</Link>
      <WorkflowActions kind={kind} workflow={w}/>
    </div>;
  }});
  return <><DataTable {...result} loading={can(kind+".read") && result.loading} title={"درخواست‌های "+label} description={"پیگیری درخواست‌های "+label+" این پذیرش"} icon={transfer?Ambulance:DoorOpen}
    columns={columns} rowKey={w=>w.id} emptyText={"درخواست "+label+" ثبت نشده است"}
    />
    {history && <Dialog title={"تاریخچهٔ "+label} onClose={()=>setHistory(null)}><History path={history}/></Dialog>}</>;
}


export function WorkflowActions({kind,workflow:w}:{kind:"transfers"|"discharges";workflow:Workflow}) {
  const can=usePermissions();
  const transfer=kind==="transfers";
  const label=transfer?"انتقال":"ترخیص";
  const base="/"+kind+"/"+w.id;
  return <>
      {w.status===0 && can(kind+".approve") && <ActionForm label={"تأیید "+label} path={base+"/approve"} description={w.reason}/>}
      {w.status===0 && can(kind+".reject") && <ActionForm variant="danger" label={"رد "+label} path={base+"/reject"} description={w.reason}/>}
      {w.status===1 && can(kind+".complete") && <ActionForm label={"تکمیل "+label} path={base+"/complete"} description={w.reason}/>}
  </>;
}

export function RequestAction({kind,admission,departments}:{kind:"transfers"|"discharges";admission:Admission;departments:Department[]}) {
  const transfer=kind==="transfers";
  const label=transfer?"انتقال":"ترخیص";
  const can=usePermissions();
  const router=useRouter();
  return <ActionForm variant={transfer?"outline":"primary"} onSaved={can(kind+".read")?id=>router.push("/"+kind+"/"+id):undefined} label={"درخواست "+label} path={"/"+kind}
      payload={data=>({admissionId:admission.id,reason:data.get("reason"),...(transfer?{toDepartmentId:data.get("toDepartmentId")}:{})})}>
      <Input id={kind+"-reason"} label="علت درخواست" name="reason" maxLength={1000} required/>
      {transfer && (can("departments.read") ? <Select label="بخش مقصد" name="toDepartmentId" defaultValue="" required><option value="" disabled>انتخاب کنید</option>
        {departments.filter(d=>d.id!==admission.departmentId).map(d=><option key={d.id} value={d.id}>{departmentName(departments,d.id)}</option>)}</Select> : <Input id="destination" name="toDepartmentId" label="شناسهٔ بخش مقصد" required/>)}
    </ActionForm>;
}
