"use client";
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
  const allowed = can("Doctor","Nurse","Receptionist");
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
    <Link className="patient-link" href={"/admissions/"+discharge.admissionId}>مشاهدهٔ پذیرش</Link>
    <div className="clinical-nav"><WorkflowActions kind="discharges" workflow={discharge}/></div>
    <History path={path}/>
  </div>;
}
