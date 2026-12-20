import type { Metadata } from "next";
import { Patients } from "@/features/patients/patients";

export const metadata: Metadata = { title: "بیماران" };
export default function Page() { return <Patients />; }
