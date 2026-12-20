import type { Metadata } from "next";
import Link from "next/link";
import { MapPinOff } from "lucide-react";
import { Brand } from "@/components/layout/brand";
import { PageHeader } from "@/components/ui/primitives";

export const metadata: Metadata = { title: "صفحه پیدا نشد" };

export default function NotFound() {
  return <main className="page-content">
    <Brand />
    <PageHeader title="صفحه پیدا نشد" description="نشانی را بررسی کنید یا به صفحهٔ ورود برگردید." icon={MapPinOff}
      action={<Link className="button button-outline" href="/">بازگشت به صفحهٔ ورود</Link>} />
  </main>;
}
