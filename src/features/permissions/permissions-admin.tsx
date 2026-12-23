"use client";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ShieldCheck } from "lucide-react";
import { Button, Checkbox, Notice, PageHeader, Select, State } from "@/components/ui/primitives";
import { Dialog } from "@/components/ui/dialog";
import { useAuth } from "@/features/auth/providers";
import { ApiError } from "@/lib/api";
import { roles, type Role } from "@/lib/contracts";
import { roleLabels } from "@/lib/fa";

interface Settings { role: Role; permissions: string[]; version: string }
const groups: Record<string,string> = {patients:"بیماران",admissions:"پذیرش",records:"پروندهٔ پزشکی",departments:"بخش‌های بیمارستان",
  transfers:"انتقال",discharges:"ترخیص",employees:"کارکنان",menu:"منوی سامانه"};
const actions: Record<string,string> = {read:"مشاهده",create:"ثبت",edit:"ویرایش",assign:"تخصیص بخش",request:"درخواست",
  approve:"تأیید",reject:"رد",complete:"تکمیل",deactivate:"غیرفعال‌سازی",restore:"بازیابی",assignRoles:"اختصاص نقش",manage:"مدیریت"};
function label(key:string) {
  const [group,action]=key.split(".");
  return (actions[action] ?? action)+" "+(groups[group] ?? group);
}

export function PermissionsAdmin() {
  const [role,setRole]=useState<Role>("Receptionist");
  const {request}=useAuth();
  const catalog=useQuery({queryKey:["permissions","catalog"],queryFn:({signal})=>request<string[]>("/admin/permissions",{signal})});
  const path="/admin/roles/"+role+"/permissions";
  const settings=useQuery({queryKey:["permissions",role],refetchOnWindowFocus:false,refetchOnReconnect:false,queryFn:({signal})=>request<Settings>(path,{signal})});
  const [notice,setNotice]=useState("");
  const [dirty,setDirty]=useState(false);
  return <div className="page-content"><PageHeader title="مدیریت دسترسی‌ها" icon={ShieldCheck}
    description="دسترسی هر نقش را برای عملیات بالینی و مدیریت سامانه تعیین کنید. تغییرات از درخواست بعدی کارکنان اعمال می‌شود."/>
    <Select label="نقش کارکنان" value={role} onChange={e=>{
      if(dirty && !window.confirm("تغییرات ذخیره نشده‌اند. نقش را عوض می‌کنید؟")) return;
      setRole(e.target.value as Role);setDirty(false);setNotice("");
    }}>{roles.filter(r=>r!=="Admin").map(r=><option key={r} value={r}>{roleLabels[r]}</option>)}</Select>
    <p>کارمند چندنقشی مجموع دسترسی‌های نقش‌های خود را دارد. دسترسی مدیر سامانه همواره کامل است.</p>
    {notice && <Notice tone="success">{notice}</Notice>}
    {catalog.error || settings.error ? <State kind="error" title="دریافت دسترسی‌ها انجام نشد" action={<Button onClick={()=>{catalog.refetch();settings.refetch();}}>تلاش دوباره</Button>}/> :
      settings.data && catalog.data ? <Editor key={role+settings.data.version} settings={settings.data} catalog={catalog.data} dirty={changed=>{setDirty(changed);setNotice("");}}
        saved={()=>{setDirty(false);setNotice("دسترسی‌های "+roleLabels[role]+" ذخیره شد.");}}/> : <p role="status">در حال دریافت دسترسی‌ها…</p>}
  </div>;
}

function Editor({settings,catalog,dirty,saved}:{settings:Settings;catalog:string[];dirty:(v:boolean)=>void;saved:()=>void}) {
  const [selected,setSelected]=useState(new Set(settings.permissions));
  const [confirm,setConfirm]=useState(false);
  const {request}=useAuth();
  const cache=useQueryClient();
  const queryKey=["permissions",settings.role];
  const added=catalog.filter(k=>selected.has(k) && !settings.permissions.includes(k));
  const removed=settings.permissions.filter(k=>!selected.has(k));
  const changed=added.length+removed.length>0;
  const save=useMutation({mutationFn:()=>request<Settings>("/admin/roles/"+settings.role+"/permissions",{
    method:"PUT",body:JSON.stringify({version:settings.version,permissions:[...selected]})
  }),onSuccess:next=>{cache.setQueryData(queryKey,next);saved();},onError:()=>setConfirm(false)});
  const conflict=save.error instanceof ApiError && save.error.status===409;
  return <section><div className="form-grid">{Object.entries(groups).map(([group,title])=><fieldset className="role-picker" key={group}>
    <legend>{title}</legend><div className="checkbox-list">{catalog.filter(k=>k.startsWith(group+".")).map(key=>
      <Checkbox key={key} checked={selected.has(key)} disabled={save.isPending} onChange={e=>{
        const next=new Set(selected);
        if(e.target.checked) next.add(key); else next.delete(key);
        setSelected(next);dirty(next.size!==settings.permissions.length || settings.permissions.some(k=>!next.has(k)));
      }}>{label(key)}</Checkbox>)}</div></fieldset>)}</div>
    {save.error && <Notice action={conflict && <Button onClick={async()=>{await cache.invalidateQueries({queryKey});dirty(false);}}>دریافت آخرین نسخه</Button>}>
      {conflict?"مدیر دیگری دسترسی‌ها را تغییر داده است. آخرین نسخه را دریافت و تغییرات خود را دوباره بررسی کنید.":save.error.message}</Notice>}
    <div className="form-actions"><Button disabled={!changed || conflict} onClick={()=>setConfirm(true)}>بررسی و ذخیره</Button></div>
    {confirm && <Dialog title={"تغییر دسترسی‌های "+roleLabels[settings.role]} onClose={()=>setConfirm(false)} busy={save.isPending}>
      {!!added.length && <p>افزوده می‌شود‌: {added.map(label).join("، ")}</p>}
      {!!removed.length && <p>گرفته می‌شود‌: {removed.map(label).join("، ")}</p>}
      <div className="form-actions"><Button pending={save.isPending} onClick={()=>save.mutate()}>تأیید و ذخیره</Button>
        <Button variant="outline" disabled={save.isPending} onClick={()=>setConfirm(false)}>بازگشت</Button></div></Dialog>}
  </section>;
}
