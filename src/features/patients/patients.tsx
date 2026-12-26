"use client";

import { useGrid } from "@/components/ui/grid";
import Link from "next/link";
import { stageLabel } from "@/features/clinical/journey";
import { useProgress, usePermissions } from "@/features/clinical/queries";
import { PatientForm } from "./registration";
import { useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { ClipboardPlus, Search, UsersRound, X } from "lucide-react";
import type { Filter, ListRequest, Page, Patient } from "@/lib/contracts";
import { formatDate, genderLabels, normalizeSearch, persianDigits } from "@/lib/fa";
import { useAuth } from "@/features/auth/providers";
import { DataTable, type Column } from "@/components/ui/data-table";
import { Badge, Button, PageHeader, SearchInput, Select } from "@/components/ui/primitives";

const columns: Column<Patient>[] = [
  { key: "name", rowHeader: true, cell: patient =>
    <span className="table-person"><span className="person-icon" aria-hidden>{patient.firstName.slice(0, 1)}</span><Link className="patient-link" href={"/patients/" + patient.id}>{patient.firstName} {patient.lastName}</Link></span> },
  { key: "nationalCode", className: "numeric", cell: patient => <bdi>{persianDigits(patient.nationalCode)}</bdi> },
  { key: "birthDate", className: "numeric", cell: patient => <bdi>{formatDate(patient.birthDate, true)}</bdi> },
  { key: "gender", cell: patient => <Badge>{genderLabels[patient.gender] ?? "نامشخص"}</Badge> },
  { key: "createdAt", className: "numeric", cell: patient => <bdi>{formatDate(patient.createdAt)}</bdi> },
];

export function Patients() {
  const { request } = useAuth();
  const [draft, setDraft] = useState({ search: "", field: "all", gender: "" });
  const [filters, setFilters] = useState(draft);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const grid = useGrid("patients", setPage);
  const searchColumns = filters.field === "all" ? ["firstName", "lastName", "nationalCode"] : [filters.field];
  const searchFilters: Filter[] = filters.search ? searchColumns.map(col => ({ col, type: "contains", value: filters.search })) : [];
  const queryBody: ListRequest = {
    pageNumber: page, pageSize, ...grid.params,
    match: searchFilters.length > 1 ? "or" : "and",
    filters: searchFilters,
    columnFilters: filters.gender ? [...grid.params.columnFilters, { col: "gender", type: "equal", value: Number(filters.gender) }] : grid.params.columnFilters,
  };
  const query = useQuery({ queryKey: ["patients", queryBody], queryFn: ({ signal }) =>
    request<Page<Patient>>("/patients/search", { method: "POST", body: JSON.stringify(queryBody), signal }) });

  function apply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFilters({ ...draft, search: normalizeSearch(draft.search) });
    setPage(1);
  }

  function clear() {
    const empty = { search: "", field: "all", gender: "" };
    setDraft(empty);
    setFilters(empty);
    setPage(1);
  }

  const can=usePermissions();
  const progress=useProgress(query.data?.items.map(patient=>patient.id) ?? []);
  const visibleColumns: Column<Patient>[] = [...columns];
  if (can("admissions.read")) visibleColumns.push({
    key:"progress",cell:patient=>{
      const item=progress.data?.find(row=>row.patientId===patient.id);
      if (progress.error) return <Button variant="ghost" onClick={()=>progress.refetch()}>تلاش دوباره</Button>;
      if (!progress.data) return "در حال بررسی…";
      return <Badge tone={!item?"neutral":item.isActive && !item.hasPendingRequest?"success":"warning"}>{stageLabel(item)}</Badge>;
    }
  });
  visibleColumns.push({key:"actions",cell:patient=>{
    const item=progress.data?.find(row=>row.patientId===patient.id);
    const href=item?"/admissions/"+item.admissionId:"/patients/"+patient.id;
    const label=item?(item.isActive?"مدیریت بستری":"ادامهٔ پذیرش"):
      (progress.data || !can("admissions.read")) && can("admissions.create")?"شروع پذیرش":"مشاهدهٔ پرونده";
    return <div className="table-actions"><Link className="button button-primary button-small" href={href}>{label}</Link>
      <PatientForm patient={patient}/></div>;
  }});
  const total = query.data?.totalCount;
  return <div className="page-content">
    <PageHeader featured title="بیماران" description="ابتدا بیمار را جست‌وجو کنید. برای شروع یا ادامهٔ بستری، از ستون «اقدام بعدی» استفاده کنید."
      icon={ClipboardPlus} action={<PatientForm />} aside={total !== undefined && <div className="hero-metric">
        <UsersRound size={20} aria-hidden /><div><strong>{persianDigits(total)}</strong><span>پرونده در نتایج</span></div>
      </div>} />
    <nav className="clinical-nav" aria-label="فهرست‌های بالینی">{can("admissions.read") && <Link className="button button-outline" href="/admissions">پذیرش‌ها</Link>}
      {can("transfers.read") && <Link className="button button-outline" href="/transfers">انتقال‌ها</Link>}
      {can("discharges.read") && <Link className="button button-outline" href="/discharges">ترخیص‌ها</Link>}</nav>
    <DataTable grid={grid} title="فهرست بیماران" icon={UsersRound} description="مشخصات و تاریخ ثبت پرونده‌ها" columns={visibleColumns}
      rows={query.data?.items ?? []} rowKey={patient => patient.id} loading={query.isPending} busy={query.isFetching}
      error={query.error?.message} onRetry={() => query.refetch()} emptyText="بیماری پیدا نشد"
      emptyDescription={filters.search || filters.gender ? "واژهٔ جست‌وجو یا فیلترها را تغییر دهید." : "پرونده‌های ثبت‌شده در این بخش نمایش داده می‌شوند."}
      pagination={query.data && { page, pageSize, total: query.data.totalCount, totalPages: query.data.totalPages,
        onPage: setPage, onPageSize: size => { setPageSize(size); setPage(1); } }}
      toolbar={<form className="filter-form" onSubmit={apply}>
        <SearchInput id="patient-search" name="search" label="جست‌وجوی بیمار" placeholder="نام یا کد ملی…" maxLength={100}
          value={draft.search} onChange={event => setDraft({ ...draft, search: event.target.value })} />
        <Select name="field" label="جست‌وجو در" value={draft.field} onChange={event => setDraft({ ...draft, field: event.target.value })}>
          <option value="all" disabled={Boolean(draft.gender)}>نام یا کد ملی</option><option value="firstName">نام</option>
          <option value="lastName">نام خانوادگی</option><option value="nationalCode">کد ملی</option>
        </Select>
        <Select name="gender" label="جنسیت" value={draft.gender} onChange={event => {
          const gender = event.target.value;
          setDraft({ ...draft, gender, field: gender && draft.field === "all" ? "firstName" : draft.field });
        }}>
          <option value="">همه</option>{genderLabels.map((label, index) => <option value={index} key={label}>{label}</option>)}
        </Select>
        <div className="filter-actions">
          <Button type="submit" variant="outline" icon={Search}>جست‌وجو</Button>
          {(draft.search || draft.gender || draft.field !== "all" || filters.search || filters.gender) &&
            <Button variant="ghost" icon={X} onClick={clear}>پاک‌کردن</Button>}
        </div>
      </form>} />
  </div>;
}
