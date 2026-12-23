import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/features/auth/providers";
import { persianDigits } from "@/lib/fa";
import { Button, Notice } from "@/components/ui/primitives";
import { usePermissions } from "./queries";

interface Summary {
  patientId:string;
  admissionId:string;
  firstName:string;
  lastName:string;
  nationalCode:string;
  departmentId:string|null;
  roomNumber:string|null;
  bedNumber:string|null;
}

export function useSummaries(admissionIds:string[]) {
  const {request}=useAuth();
  const can=usePermissions();
  const ids=[...new Set(admissionIds)].sort();
  return useQuery({
    queryKey:["clinical","summaries",ids],
    enabled:can("patients.read") && can("admissions.read") && ids.length>0,
    queryFn:({signal})=>request<Summary[]>("/admissions/patient-summaries",{
      method:"POST",body:JSON.stringify(ids),signal
    }),
    select:rows=>new Map(rows.map(row=>[row.admissionId,row])),
  });
}

export function PatientIdentity({patient}:{patient:Summary}) {
  return <div className="queue-patient">
    <Link className="patient-link" href={"/patients/"+patient.patientId}>{patient.firstName} {patient.lastName}</Link>
    <small>کد ملی <bdi>{persianDigits(patient.nationalCode)}</bdi></small>
  </div>;
}

export function RequestPatient({admissionId}:{admissionId:string}) {
  const summary=useSummaries([admissionId]);
  const can=usePermissions();
  if (!can("admissions.read")) return null;
  const admissionLink=<Link className="button button-outline" href={"/admissions/"+admissionId}>مشاهدهٔ پذیرش</Link>;
  if (!can("patients.read")) return admissionLink;
  const patient=summary.data?.get(admissionId);
  if (summary.isPending) return <p role="status">در حال دریافت مشخصات بیمار…</p>;
  if (!patient) return <Notice action={<Button onClick={()=>summary.refetch()}>تلاش دوباره</Button>}>مشخصات بیمار در دسترس نیست.</Notice>;
  return <div className="care-card"><div className="care-action">
    <PatientIdentity patient={patient}/>
    {admissionLink}
  </div></div>;
}
