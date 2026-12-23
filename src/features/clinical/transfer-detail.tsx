"use client";
import { RequestPatient } from "./patient-summary";
import { Journey } from "./journey";
import Link from "next/link";
import { Ambulance } from "lucide-react";
import { Button, PageHeader, State } from "@/components/ui/primitives";
import { History } from "./history";
import { WorkflowActions } from "./workflows";
import { departmentName, workflowStates, type Department, type Workflow } from "./model";
import { usePermissions,useResource } from "./queries";
import { formatDate } from "@/lib/fa";

export function TransferDetail({id}:{id:string}) {
  const can=usePermissions();
  const allowed=can("transfers.read");
  const transfer=useResource<Workflow>("/transfers/"+id,allowed);
  const departments=useResource<Department[]>("/departments",allowed && can("departments.read"));
  if(!allowed) return <State title="دسترسی ندارید"/>;
  const t=transfer.data, ds=departments.data??[];
  if(!t) {const error=transfer.error??departments.error;return <State kind={error?"error":"loading"}
    title={error?.message??"در حال دریافت انتقال…"} action={error && <Button onClick={()=>{transfer.refetch();}}>تلاش دوباره</Button>}/>;}
  return <div className="page-content clinical-page"><Link href="/transfers">بازگشت به انتقال‌ها</Link>
    <PageHeader title="جزئیات انتقال" icon={Ambulance} description={[workflowStates[t.status],formatDate(t.requestedAt),departmentName(ds,t.fromDepartmentId)+" به "+departmentName(ds,t.toDepartmentId)].join(" · ")}/>
    <p>علت درخواست: {t.reason}</p><RequestPatient admissionId={t.admissionId}/>
    <section className="care-card">
      <Journey steps={t.status===3?["ثبت درخواست","رد درخواست"]:["ثبت درخواست","تأیید درخواست","تکمیل"]} step={t.status===3?2:t.status+1}/>
      <div className="care-action"><strong>{["در انتظار تأیید یا رد درخواست","تأیید شده و آمادهٔ تکمیل","فرایند تکمیل شد","درخواست رد شد"][t.status]}</strong>
      <div className="care-buttons"><WorkflowActions kind="transfers" workflow={t}/></div></div>
    </section>
    <History path={"/transfers/"+id}/></div>;
}