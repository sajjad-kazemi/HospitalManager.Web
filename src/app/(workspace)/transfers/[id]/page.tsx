import { TransferDetail } from "@/features/clinical/transfer-detail";
export const metadata={title:"جزئیات انتقال"};
export default async function Page({params}:{params:Promise<{id:string}>}) {return <TransferDetail id={(await params).id}/>;}
