import type { Metadata } from "next";
import { MenuAdmin } from "@/features/navigation/menu-admin";

export const metadata: Metadata = { title: "مدیریت منو" };
export default function Page() { return <MenuAdmin />; }
