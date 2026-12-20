import { PatientFile } from "@/features/clinical/patient-file";
export const metadata = { title:"پروندهٔ بیمار" };
export default async function Page({params}:{params:Promise<{id:string}>}) {
  const {id}=await params;
  return <PatientFile key={id} id={id}/>;
}
