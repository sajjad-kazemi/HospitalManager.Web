"use client";
import { Building2 } from "lucide-react";
import { DataTable } from "@/components/ui/data-table";
import { PageHeader } from "@/components/ui/primitives";
import { departmentName, type Department } from "./model";
import { useResource } from "./queries";

export function Departments() {
  const query = useResource<Department[]>("/departments");
  const rows = query.data ?? [];
  return <div className="page-content">
    <PageHeader title="بخش‌های بیمارستان" icon={Building2} description="بخش‌های قابل انتخاب هنگام پذیرش و انتقال بیمار"/>
    <DataTable tableId="departments" title="فهرست بخش‌ها" description="نام و کد ثبت‌شدهٔ هر بخش" icon={Building2} rows={rows} rowKey={d=>d.id}
      columns={[{key:"name",value:d=>departmentName(rows,d.id),cell:d=>departmentName(rows,d.id)},
        {key:"code",cell:d=><bdi>{d.code}</bdi>}]}
      loading={query.isPending} error={query.error?.message} onRetry={()=>query.refetch()} emptyText="بخشی ثبت نشده است"/>
  </div>;
}
