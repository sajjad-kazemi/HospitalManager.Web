import { Suspense } from "react";
import { ClinicalQueue } from "@/features/clinical/queue";
export const metadata={title:"ترخیص‌ها"};
export default function Page(){return <Suspense fallback={<p>در حال بارگذاری…</p>}><ClinicalQueue kind="discharges"/></Suspense>;}
