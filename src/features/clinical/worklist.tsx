"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, ClipboardList, Search, Ambulance, DoorOpen, Stethoscope, Bed, RefreshCw, type LucideIcon } from "lucide-react";
import { Button, PageHeader, Notice } from "@/components/ui/primitives";
import { useAuth } from "@/features/auth/providers";
import { PatientForm } from "@/features/patients/registration";
import { persianDigits, roleLabels } from "@/lib/fa";
import type { Role } from "@/lib/contracts";
import { usePermissions } from "./queries";

interface Task {
  key:string;
  title:string;
  href:string;
  icon:LucideIcon;
  actions:string[];
}

const queues:Task[]=[
  {key:"awaitingRecord",title:"ثبت پروندهٔ پزشکی",href:"/admissions?status=0&record=no",icon:Stethoscope,actions:["records.create"]},
  {key:"awaitingDepartment",title:"تخصیص بخش",href:"/admissions?status=0&record=yes",icon:ClipboardList,actions:["admissions.assign"]},
  {key:"active",title:"بیماران بستری",href:"/admissions?status=1",icon:Bed,actions:["transfers.request","discharges.request"]},
  {key:"transfersRequested",title:"بررسی درخواست انتقال",href:"/transfers?status=0",icon:Ambulance,actions:["transfers.approve","transfers.reject"]},
  {key:"transfersApproved",title:"تکمیل انتقال",href:"/transfers?status=1",icon:Ambulance,actions:["transfers.complete"]},
  {key:"dischargesRequested",title:"بررسی درخواست ترخیص",href:"/discharges?status=0",icon:DoorOpen,actions:["discharges.approve","discharges.reject"]},
  {key:"dischargesApproved",title:"تکمیل ترخیص",href:"/discharges?status=1",icon:DoorOpen,actions:["discharges.complete"]},
];

const priorities:Record<Role,string[]>={
  Doctor:["awaitingRecord","dischargesRequested","transfersRequested"],
  Receptionist:["awaitingDepartment","dischargesApproved"],
  Nurse:["transfersApproved","active"],
  Admin:queues.map(task=>task.key),
};

export function Worklist() {
  const can=usePermissions();
  const {session,request}=useAuth();
  const roles=session?.user.roles??[];
  const priority=[...new Set(roles.flatMap(role=>priorities[role]??[]))];
  const dashboard=useQuery({
    queryKey:["clinical","dashboard"],staleTime:0,
    queryFn:({signal})=>request<Record<string,number|null>>("/dashboard",{signal}),
  });
  const counts=dashboard.data;
  const visible=queues.filter(task=>counts?.[task.key]!=null);
  const assigned=visible.filter(task=>can(...task.actions));
  const rank=(task:Task)=>priority.includes(task.key)?priority.indexOf(task.key):queues.length;
  assigned.sort((a,b)=>rank(a)-rank(b));
  const other=visible.filter(task=>!assigned.includes(task));
  function section(title:string,tasks:Task[]) {
    if (!tasks.length) return null;
    return <section><h2 className="work-title">{title}</h2>
      <div className="work-grid">{tasks.map(({key,title,href,icon:Icon})=>
        <Link key={key} className="queue-link" href={href}>
          <Icon aria-hidden size={22}/><span>{title}</span>
          <strong>{persianDigits(counts?.[key]??0)}</strong><ArrowLeft size={17} aria-hidden/>
        </Link>)}</div></section>;
  }
  return <div className="page-content">
    <PageHeader featured title={"سلام، "+session?.user.firstName} icon={ClipboardList}
      description={"کارتابل "+(roles.map(r=>roleLabels[r]).join(" و ")||"کارکنان")}
      action={<Button variant="outline" icon={RefreshCw} pending={dashboard.isFetching} onClick={()=>dashboard.refetch()}>به‌روزرسانی</Button>}/>
    {can("patients.read") && <section className="care-card"><div className="care-action">
      <div><strong>{can("admissions.create")?"شروع پذیرش":"پرونده‌های بیماران"}</strong>
        <p>بیمار را با نام یا کد ملی پیدا کنید و وضعیت پرونده را ببینید.</p></div>
      <div className="care-buttons"><Link className="button button-primary" href="/patients"><Search size={17}/>جست‌وجوی بیمار</Link>
        <PatientForm/></div></div></section>}
    {dashboard.isPending && <p role="status">در حال دریافت صف‌های کاری…</p>}
    {dashboard.error && <Notice>{dashboard.error.message}</Notice>}
    {section("اقدام‌های من",assigned)}
    {section("پیگیری سایر صف‌ها",other)}
    {counts && !visible.length && <p>صف بالینی در دسترس شما نیست.</p>}
    {(can("employees.read","menu.manage") || roles.includes("Admin")) && <section>
      <h2 className="work-title">مدیریت سامانه</h2><div className="clinical-nav">
        {can("employees.read") && <Link className="button button-outline" href="/admin/users">مدیریت کاربران</Link>}
        {can("menu.manage") && <Link className="button button-outline" href="/admin/menu">مدیریت منو</Link>}
        {roles.includes("Admin") && <Link className="button button-outline" href="/admin/permissions">مدیریت دسترسی‌ها</Link>}
      </div></section>}
  </div>;
}
