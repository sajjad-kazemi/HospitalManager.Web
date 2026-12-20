import { AdmissionFile } from "@/features/clinical/admission-file";
export const metadata = { title:"پروندهٔ پذیرش" };
export default async function Page({params}:{params:Promise<{id:string}>}) {
  const {id}=await params;
  return <AdmissionFile key={id} id={id}/>;
}
