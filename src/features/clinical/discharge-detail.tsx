"use client";
import { RequestPatient } from "./patient-summary";
import { Journey } from "./journey";
import Link from "next/link";
import { DoorOpen } from "lucide-react";
import { Button, PageHeader, State } from "@/components/ui/primitives";
import { formatDate } from "@/lib/fa";
import { History } from "./history";
import { WorkflowActions } from "./workflows";
import { workflowStates, type Workflow } from "./model";
import { useResource, usePermissions } from "./queries";

export function DischargeDetail({id}:{id:string}) {
  const can = usePermissions();
  const allowed = can("discharges.read");
  const path = "/discharges/"+id;
  const query = useResource<Workflow>(path, allowed);
  if (!allowed) return <State title="دسترسی ندارید"/>;
  if (!query.data) return <State kind={query.error?"error":"loading"} title={query.error?.message??"در حال دریافت ترخیص…"}
    action={query.error && <Button onClick={()=>query.refetch()}>تلاش دوباره</Button>}/>;
  const discharge = query.data;
  return <div className="page-content clinical-page">
    <Link href="/discharges">بازگشت به ترخیص‌ها</Link>
    <PageHeader title="جزئیات ترخیص" icon={DoorOpen} description={workflowStates[discharge.status]+" · "+formatDate(discharge.requestedAt)}/>
    <p>علت درخواست: {discharge.reason}</p>
    {discharge.completedAt && <p>تاریخ ترخیص: {formatDate(discharge.completedAt)}</p>}
    <RequestPatient admissionId={discharge.admissionId}/>
    <section className="care-card">
      <Journey steps={discharge.status===3?["ثبت درخواست","رد درخواست"]:["ثبت درخواست","تأیید درخواست","تکمیل"]} step={discharge.status===3?2:discharge.status+1}/>
      <div className="care-action"><strong>{["در انتظار تأیید یا رد درخواست","تأیید شده و آمادهٔ تکمیل","فرایند تکمیل شد","درخواست رد شد"][discharge.status]}</strong>
      <div className="care-buttons"><WorkflowActions kind="discharges" workflow={discharge}/></div></div>
    </section>
    <History path={path}/>
  </div>;
}
