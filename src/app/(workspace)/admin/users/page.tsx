import type { Metadata } from "next";
import { UsersAdmin } from "@/features/employees/users-admin";

export const metadata: Metadata = { title: "مدیریت کاربران" };
export default function Page() { return <UsersAdmin />; }
