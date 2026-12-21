"use client";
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
  const allowed=can("Doctor","Nurse");
  const transfer=useResource<Workflow>("/transfers/"+id,allowed);
  const departments=useResource<Department[]>("/departments",allowed);
  if(!allowed) return <State title="دسترسی ندارید"/>;
  const t=transfer.data, ds=departments.data;
  if(!t || !ds) {const error=transfer.error??departments.error;return <State kind={error?"error":"loading"}
    title={error?.message??"در حال دریافت انتقال…"} action={error && <Button onClick={()=>{transfer.refetch();departments.refetch();}}>تلاش دوباره</Button>}/>;}
  return <div className="page-content clinical-page"><Link href="/transfers">بازگشت به انتقال‌ها</Link>
    <PageHeader title="جزئیات انتقال" icon={Ambulance} description={[workflowStates[t.status],formatDate(t.requestedAt),departmentName(ds,t.fromDepartmentId)+" به "+departmentName(ds,t.toDepartmentId)].join(" · ")}/>
    <p>علت درخواست: {t.reason}</p><Link className="patient-link" href={"/admissions/"+t.admissionId}>مشاهدهٔ پذیرش</Link>
    <div className="clinical-nav"><WorkflowActions kind="transfers" workflow={t}/></div>
    <History path={"/transfers/"+id}/></div>;
}