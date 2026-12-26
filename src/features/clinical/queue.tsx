"use client";
import { useGrid } from "@/components/ui/grid";
import { useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Ambulance, ClipboardList, DoorOpen } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/features/auth/providers";
import { DataTable, type Column } from "@/components/ui/data-table";
import { PersianDateField } from "@/components/ui/persian-date-field";
import { PatientIdentity, useSummaries } from "./patient-summary";
import { Badge, Button, PageHeader, Select, State } from "@/components/ui/primitives";
import type { Filter, Page } from "@/lib/contracts";
import { formatDate } from "@/lib/fa";
import { admissionStates, departmentName, workflowStates, type Admission, type Department, type Workflow } from "./model";
import { usePermissions, useResource } from "./queries";

type QueueKind = "admissions" | "transfers" | "discharges";

export function ClinicalQueue({kind}:{kind:QueueKind}) {
  const can = usePermissions();
  if (!can(kind+".read"))
    return <State title="دسترسی ندارید" />;
  return <QueueWithFilters kind={kind}/>;
}

function QueueWithFilters({kind}:{kind:QueueKind}) {
  const params = useSearchParams();
  const status = params.get("status");
  const record = kind==="admissions" && status==="0" ? params.get("record") : null;
  const initial = status==="0" || status==="1" ? status : "";
  return <Queue key={kind+initial+record} kind={kind} initial={initial} record={record}/>;
}

function Queue({kind,initial,record}:{kind:QueueKind;initial:string;record:string|null}) {
  const can = usePermissions();
  const transfer = kind === "transfers";
  const admission = kind === "admissions";
  const title = !transfer && !admission ? "ترخیص‌ها" : transfer ? "انتقال‌ها" : "پذیرش‌ها";
  const icon = transfer ? Ambulance : admission ? ClipboardList : DoorOpen;
  const {request} = useAuth();
  const startingFilters:Filter[]=initial ? [{col:"status",type:"equal",value:Number(initial)}] : [];
  if(record==="yes" || record==="no") startingFilters.push({col:"hasMedicalRecord",type:"equal",value:record==="yes"});
  const [filters,setFilters] = useState<Filter[]>(startingFilters);
  const [page,setPage] = useState(1);
  const [pageSize,setSize] = useState(10);
  const grid = useGrid(kind, setPage);
  const [formVersion,setFormVersion] = useState(0);
  const [rangeError,setRangeError] = useState("");
  const departments = useResource<Department[]>("/departments",can("departments.read"));
  const list = useQuery({queryKey:["clinical",kind,filters,page,pageSize,grid.params],
    queryFn:({signal})=>request<Page<Admission|Workflow>>("/"+kind+"/search",{method:"POST",signal,
      body:JSON.stringify({pageNumber:page,pageSize,...grid.params,filters})})});
  const rows=list.data?.items ?? [];
  const showPatient=can("patients.read") && can("admissions.read");
  const admissionId=(row:Admission|Workflow)=>"patientId" in row ? row.id : row.admissionId;
  const names=useSummaries(rows.map(admissionId));
  const columns:Column<Admission|Workflow>[] = [
    {key:"date",cell:r=>formatDate("requestedAt" in r ? r.requestedAt : r.admissionDate)},
    {key:"status",cell:r=><Badge tone={r.status===0?"warning":r.status===1?"accent":"neutral"}>{(admission?admissionStates:workflowStates)[r.status]}</Badge>},
  ];
  if (showPatient) columns.unshift({key:"patient",cell:r=>{
    const patient=names.data?.get(admissionId(r));
    return patient ? <PatientIdentity patient={patient}/> : names.isPending?"در حال دریافت…":"نامشخص";
  }});
  if (can("departments.read") && (admission || transfer || showPatient)) columns.push({
    key:"department",cell:r=>{
      const list=departments.data??[];
      if(transfer && "fromDepartmentId" in r)
        return departmentName(list,r.fromDepartmentId)+" / "+departmentName(list,r.toDepartmentId);
      return departmentName(list,"patientId" in r?r.departmentId:names.data?.get(r.admissionId)?.departmentId);
    }
  });
  if (!admission) columns.push({key:"reason",cell:r=>"reason" in r && r.reason});
  columns.push({key:"open",cell:r=><Link className="button button-primary button-small" href={"/"+kind+"/"+r.id}>{transfer?"مشاهدهٔ انتقال":admission?"مشاهدهٔ پذیرش":"مشاهدهٔ ترخیص"}</Link>});

  function apply(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form=new FormData(event.currentTarget);
    const value=(key:string)=>String(form.get(key)??"");
    const from=value("from"), to=value("to");
    if (from && to && from>to) { setRangeError("تاریخ پایان باید بعد از تاریخ شروع یا برابر آن باشد."); return; }
    const next:Filter[]=[];
    const dateField=admission?"admissionDate":"requestedAt";
    if(value("status")) next.push({col:"status",type:"equal",value:Number(value("status"))});
    if(value("record")) next.push({col:"hasMedicalRecord",type:"equal",value:value("record")==="yes"});
    if(from) next.push({col:dateField,type:"greaterThanOrEqual",value:from+"T00:00:00+03:30"});
    if(to) next.push({col:dateField,type:"lessThan",value:new Date(Date.parse(to+"T00:00:00+03:30")+86400000).toISOString()});
    for(const field of ["fromDepartmentId","toDepartmentId"])
      if(value(field)) next.push({col:field,type:"equal",value:value(field)});
    setRangeError(""); setFilters(next); setPage(1);
  }

  return <div className="page-content"><PageHeader title={title} icon={icon} description={kind==="discharges"?"پیگیری درخواست‌های ترخیص بیمارستان":transfer?"پیگیری درخواست‌های انتقال بین بخش‌ها":"مشاهده و پیگیری پذیرش‌های بیمارستان"}/>
    <DataTable grid={grid} title={"فهرست "+title} description="برای مرتب‌سازی عنوان ستون را انتخاب کنید" icon={icon} columns={columns} rows={rows}
      rowKey={r=>r.id} loading={list.isPending} busy={list.isFetching} error={(list.error??departments.error??names.error)?.message}
      onRetry={()=>{list.refetch();if(can("departments.read")) departments.refetch();if(showPatient && rows.length) names.refetch();}} emptyText="نتیجه‌ای پیدا نشد"
      pagination={list.data && {page,pageSize,total:list.data.totalCount,totalPages:list.data.totalPages,onPage:setPage,onPageSize:n=>{setSize(n);setPage(1);}}}
      toolbar={<form key={formVersion} className="filter-form" onSubmit={apply} onReset={()=>{setFormVersion(v=>v+1);setFilters([]);setPage(1);setRangeError("");}}>
        <Select defaultValue={formVersion?"":initial} name="status" label="وضعیت"><option value="">همه</option>{(admission?admissionStates:workflowStates).map((s,i)=><option key={s} value={i}>{s}</option>)}</Select>
        {admission && <Select label="پروندهٔ پزشکی" name="record" defaultValue={formVersion?"":record??""}>
          <option value="">همه</option><option value="no">ثبت نشده</option><option value="yes">ثبت شده</option>
        </Select>}
        <PersianDateField name="from" id="queue-from" label="از تاریخ"/><PersianDateField name="to" id="queue-to" label="تا تاریخ"/>
        {transfer && can("departments.read") && ["fromDepartmentId","toDepartmentId"].map((key,i)=><Select key={key} name={key} label={i?"بخش مقصد":"بخش مبدأ"}>
          <option value="">همه</option>{departments.data?.map(d=><option key={d.id} value={d.id}>{departmentName(departments.data??[],d.id)}</option>)}</Select>)}
        <Button type="submit">اعمال فیلتر</Button><Button type="reset" variant="ghost">پاک‌کردن</Button>
        {rangeError && <p role="alert">{rangeError}</p>}
      </form>}/>
  </div>;
}
