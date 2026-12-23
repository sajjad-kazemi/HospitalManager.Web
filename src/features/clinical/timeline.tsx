import Link from "next/link";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Clock3 } from "lucide-react";
import { Button, Notice } from "@/components/ui/primitives";
import { useAuth } from "@/features/auth/providers";
import { formatDate, persianDigits } from "@/lib/fa";
import type { Page } from "@/lib/contracts";
import { steps } from "./history";
import { usePermissions } from "./queries";

interface TimelineEvent {
  id:string; at:string; step:string; resource:string;
  resourceId:string; admissionId:string|null; detail:string|null;
}
const time=new Intl.DateTimeFormat("fa-IR",{hour:"2-digit",minute:"2-digit",timeZone:"Asia/Tehran"});

export function Timeline({id}:{id:string}) {
  const [page,setPage]=useState(1);
  const {request}=useAuth();
  const can=usePermissions();
  const query=useQuery({
    queryKey:["clinical","timeline",id,page],
    queryFn:({signal})=>request<Page<TimelineEvent>>("/patients/"+id+"/timeline?pageSize=10&pageNumber="+page,{signal}),
  });
  return <section className="patient-timeline">
    <h2><Clock3 size={20} aria-hidden/>خط زمانی بیمار</h2>
    {query.isPending && <p role="status">در حال دریافت رویدادها…</p>}
    {query.error && <Notice action={<Button onClick={()=>query.refetch()}>تلاش دوباره</Button>}>{query.error.message}</Notice>}
    <ol>{query.data?.items.map(event=>{
      const target=event.resource==="records" ? (can("admissions.read")?"/admissions/"+event.admissionId:null)
        : event.resource==="patients"?null:"/"+event.resource+"/"+event.resourceId;
      const title=steps[event.step]??event.step;
      return <li key={event.id}>
        <time dateTime={event.at}>{formatDate(event.at)} · {time.format(new Date(event.at))}</time>
        <div>{target?<Link className="patient-link" href={target}>{title}</Link>:<strong>{title}</strong>}
          {event.detail && <p>{event.detail}</p>}</div>
      </li>;
    })}</ol>
    {query.data && query.data.totalPages>1 && <div className="care-buttons">
      <Button variant="outline" disabled={page===1} onClick={()=>setPage(page-1)}>جدیدتر</Button>
      <span>{persianDigits(page)} از {persianDigits(query.data.totalPages)}</span>
      <Button variant="outline" disabled={page>=query.data.totalPages} onClick={()=>setPage(page+1)}>قدیمی‌تر</Button>
    </div>}
  </section>;
}
