import { DischargeDetail } from "@/features/clinical/discharge-detail";
export const metadata={title:"جزئیات ترخیص"};
export default async function Page({params}:{params:Promise<{id:string}>}) {return <DischargeDetail id={(await params).id}/>;}
