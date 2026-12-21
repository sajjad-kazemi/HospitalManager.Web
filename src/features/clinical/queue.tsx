"use client";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Ambulance, ClipboardList, DoorOpen } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/features/auth/providers";
import { DataTable, type Column } from "@/components/ui/data-table";
import { PersianDateField } from "@/components/ui/persian-date-field";
import { Button, PageHeader, Select, State } from "@/components/ui/primitives";
import type { Filter, Page, Patient } from "@/lib/contracts";
import { formatDate } from "@/lib/fa";
import { admissionStates, departmentName, workflowStates, type Admission, type Department, type Workflow } from "./model";
import { usePermissions, useResource } from "./queries";

type QueueKind = "admissions" | "transfers" | "discharges";

export function ClinicalQueue({kind}:{kind:QueueKind}) {
  const can = usePermissions();
  if (!can("Doctor","Nurse", ...(kind !== "transfers" ? ["Receptionist" as const] : [])))
    return <State title="دسترسی ندارید" />;
  return <Queue kind={kind}/>;
}

function Queue({kind}:{kind:QueueKind}) {
  const transfer = kind === "transfers";
  const admission = kind === "admissions";
  const title = !transfer && !admission ? "ترخیص‌ها" : transfer ? "انتقال‌ها" : "پذیرش‌ها";
  const icon = transfer ? Ambulance : admission ? ClipboardList : DoorOpen;
  const {request} = useAuth();
  const [filters,setFilters] = useState<Filter[]>([]);
  const [page,setPage] = useState(1);
  const [pageSize,setSize] = useState(10);
  const [formVersion,setFormVersion] = useState(0);
  const [rangeError,setRangeError] = useState("");
  const departments = useResource<Department[]>("/departments",kind !== "discharges");
  const list = useQuery({queryKey:["clinical",kind,filters,page,pageSize],
    queryFn:({signal})=>request<Page<Admission|Workflow>>("/"+kind+"/search",{method:"POST",signal,
      body:JSON.stringify({pageNumber:page,pageSize,filters})})});
  const rows=list.data?.items ?? [];
  const names = usePatientNames(rows.flatMap(r=>"patientId" in r ? [r.patientId] : []));
  const columns:Column<Admission|Workflow>[] = [
    {key:"date",header:"تاریخ",cell:r=>formatDate("requestedAt" in r ? r.requestedAt : r.admissionDate)},
    {key:"status",header:"وضعیت",cell:r=>(admission?admissionStates:workflowStates)[r.status]},
  ];
  if (admission) columns.unshift({key:"patient",header:"بیمار",cell:r=>{
    if (!("patientId" in r)) return null;
    const patient=names.data?.get(r.patientId);
    return <Link href={"/patients/"+r.patientId}>{patient ? patient.firstName+" "+patient.lastName : "پروندهٔ بیمار"}</Link>;
  }});
  if (kind !== "discharges") columns.push({key:"department",header:transfer?"مبدأ / مقصد":"بخش",cell:r=>"departmentId" in r
    ? departmentName(departments.data??[],r.departmentId)
    : [r.fromDepartmentId,r.toDepartmentId].map(id=>departmentName(departments.data??[],id)).join(" / ")});
  if (!admission) columns.push({key:"reason",header:"علت",cell:r=>"reason" in r && r.reason});
  columns.push({key:"open",header:"جزئیات",cell:r=><Link className="patient-link" href={"/"+kind+"/"+r.id}>{transfer?"مشاهدهٔ انتقال":admission?"مشاهدهٔ پذیرش":"مشاهدهٔ ترخیص"}</Link>});

  function apply(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form=new FormData(event.currentTarget);
    const value=(key:string)=>String(form.get(key)??"");
    const from=value("from"), to=value("to");
    if (from && to && from>to) { setRangeError("تاریخ پایان باید بعد از تاریخ شروع یا برابر آن باشد."); return; }
    const next:Filter[]=[];
    const dateField=admission?"admissionDate":"requestedAt";
    if(value("status")) next.push({col:"status",type:"equal",value:Number(value("status"))});
    if(from) next.push({col:dateField,type:"greaterThanOrEqual",value:from+"T00:00:00+03:30"});
    if(to) next.push({col:dateField,type:"lessThan",value:new Date(Date.parse(to+"T00:00:00+03:30")+86400000).toISOString()});
    for(const field of ["fromDepartmentId","toDepartmentId"])
      if(value(field)) next.push({col:field,type:"equal",value:value(field)});
    setRangeError(""); setFilters(next); setPage(1);
  }

  return <div className="page-content"><PageHeader title={title} icon={icon} description={kind==="discharges"?"پیگیری درخواست‌های ترخیص بیمارستان":transfer?"پیگیری درخواست‌های انتقال بین بخش‌ها":"مشاهده و پیگیری پذیرش‌های بیمارستان"}/>
    <DataTable title={"فهرست "+title} description="به ترتیب جدیدترین" icon={icon} columns={columns} rows={rows}
      rowKey={r=>r.id} loading={list.isPending} busy={list.isFetching} error={(list.error??departments.error??names.error)?.message}
      onRetry={()=>{list.refetch();if(kind!=="discharges") departments.refetch();if(admission && rows.length) names.refetch();}} emptyText="نتیجه‌ای پیدا نشد"
      pagination={list.data && {page,pageSize,total:list.data.totalCount,totalPages:list.data.totalPages,onPage:setPage,onPageSize:n=>{setSize(n);setPage(1);}}}
      toolbar={<form key={formVersion} className="filter-form" onSubmit={apply} onReset={()=>{setFormVersion(v=>v+1);setFilters([]);setPage(1);setRangeError("");}}>
        <Select name="status" label="وضعیت"><option value="">همه</option>{(admission?admissionStates:workflowStates).map((s,i)=><option key={s} value={i}>{s}</option>)}</Select>
        <PersianDateField name="from" id="queue-from" label="از تاریخ"/><PersianDateField name="to" id="queue-to" label="تا تاریخ"/>
        {transfer && ["fromDepartmentId","toDepartmentId"].map((key,i)=><Select key={key} name={key} label={i?"بخش مقصد":"بخش مبدأ"}>
          <option value="">همه</option>{departments.data?.map(d=><option key={d.id} value={d.id}>{departmentName(departments.data??[],d.id)}</option>)}</Select>)}
        <Button type="submit">اعمال فیلتر</Button><Button type="reset" variant="ghost">پاک‌کردن</Button>
        {rangeError && <p role="alert">{rangeError}</p>}
      </form>}/>
  </div>;
}

// The search API permits at most 20 predicates in one request.
function usePatientNames(patientIds:string[]) {
  const {request}=useAuth();
  const ids=[...new Set(patientIds)].sort();
  return useQuery({queryKey:["clinical","patient-names",ids],enabled:ids.length>0,queryFn:async({signal})=>{
    const names=new Map<string,Patient>();
    for(let i=0;i<ids.length;i+=20) {
      const filters=ids.slice(i,i+20).map(value=>({col:"id",type:"equal",value}));
      const result=await request<Page<Patient>>("/patients/search",{method:"POST",signal,
        body:JSON.stringify({pageSize:20,match:"or",filters})});
      for(const patient of result.items) names.set(patient.id,patient);
    }
    return names;
  }});
}
