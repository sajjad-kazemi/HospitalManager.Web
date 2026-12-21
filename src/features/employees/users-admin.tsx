"use client";

import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, RotateCcw, Search, ShieldCheck, Trash2, UserPlus, UsersRound, X } from "lucide-react";
import { roles, type Employee, type Page } from "@/lib/contracts";
import { formatDate, roleLabels } from "@/lib/fa";
import { useAuth } from "@/features/auth/providers";
import { DataTable, type Column } from "@/components/ui/data-table";
import { Dialog } from "@/components/ui/dialog";
import { Button, Input, Notice, PageHeader, SearchInput, Select, StatusBadge } from "@/components/ui/primitives";
import { RoleBadges, RolePicker } from "@/components/ui/role-controls";

const defaultFilters = { search: "", role: "", status: "active" };
type Editor = { kind: "create" } | { kind: "edit"; employee: Employee };

export function UsersAdmin() {
  const { request, session } = useAuth();
  const cache = useQueryClient();
  const [filters, setFilters] = useState(defaultFilters);
  const [filterVersion, setFilterVersion] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [editor, setEditor] = useState<Editor | null>(null);
  const [detailId,setDetailId] = useState<string | null>(null);
  const detail = useQuery({queryKey:["employees","detail",detailId],enabled:!!detailId,
    staleTime:0,queryFn:({signal})=>request<Employee>("/employees/"+detailId,{signal})});
  const [confirm, setConfirm] = useState<Employee | null>(null);
  const [notice, setNotice] = useState("");
  const params = new URLSearchParams({ pageNumber: String(page), pageSize: String(pageSize), status: filters.status });
  if (filters.search) params.set("search", filters.search);
  if (filters.role) params.set("role", filters.role);
  const employees = useQuery({
    queryKey: ["employees", page, pageSize, filters],
    queryFn: ({ signal }) => request<Page<Employee>>("/employees?" + params, { signal }),
  });
  const changeStatus = useMutation({
    mutationFn: (employee: Employee) => employee.isActive
      ? request<Employee>("/employees/" + employee.id + "?version=" + encodeURIComponent(employee.version), { method: "DELETE" })
      : request<Employee>("/employees/" + employee.id + "/restore", {
          method: "POST", body: JSON.stringify({ version: employee.version }),
        }),
    onSuccess: async (_, employee) => {
      setNotice(employee.isActive ? "حساب کاربر غیرفعال شد." : "حساب کاربر بازیابی شد.");
      setConfirm(null);
      setDetailId(null);
      setPage(1);
      await cache.invalidateQueries({ queryKey: ["employees"] });
    },
  });
  function applyFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setFilters({ search: String(data.get("search")).trim(), role: String(data.get("role")), status: String(data.get("status")) });
    setPage(1);
  }
  function clearFilters() {
    setFilters(defaultFilters);
    setFilterVersion(version => version + 1);
    setPage(1);
  }
  function closeConfirmation() {
    setConfirm(null);
    changeStatus.reset();
  }

  const columns: Column<Employee>[] = [
    { key: "name", header: "نام و نام خانوادگی", rowHeader: true, cell: employee => <span className="table-person">
      <span className="person-icon" aria-hidden>{employee.firstName.slice(0, 1)}</span>{employee.firstName} {employee.lastName}
    </span> },
    { key: "email", header: "ایمیل", className: "break-cell", cell: employee => <bdi>{employee.email}</bdi> },
    { key: "roles", header: "نقش‌ها", cell: employee => <RoleBadges assigned={employee.roles} /> },
    { key: "status", header: "وضعیت", cell: employee =>
      <StatusBadge active={employee.isActive} activeLabel="فعال" inactiveLabel="غیرفعال" /> },
    { key: "createdAt", header: "تاریخ ایجاد", className: "numeric", cell: employee => <bdi>{formatDate(employee.createdAt)}</bdi> },
    { key: "actions", header: "عملیات", className: "action-cell", cell: employee => <div className="table-actions">
      <Button variant="ghost" size="small" onClick={()=>setDetailId(employee.id)}>جزئیات</Button>
      <Button variant="ghost" size="small" icon={Pencil} onClick={() => setEditor({ kind: "edit", employee })}>ویرایش</Button>
      {employee.isActive
        ? <Button variant="ghost" size="small" icon={Trash2} className="danger-text" disabled={employee.id === session?.user.userId || changeStatus.isPending}
            onClick={() => { changeStatus.reset(); setConfirm(employee); }}>حذف</Button>
        : <Button variant="ghost" size="small" icon={RotateCcw} disabled={changeStatus.isPending} onClick={() => changeStatus.mutate(employee)}>بازیابی</Button>}
    </div> },
  ];

  return <div className="page-content">
    <PageHeader title="مدیریت کاربران" description="حساب کارکنان، نقش‌ها و دسترسی ورود آن‌ها را مدیریت کنید." icon={ShieldCheck}
      action={<Button icon={UserPlus} onClick={() => setEditor({ kind: "create" })}>افزودن کاربر</Button>} />
    {notice && <Notice tone="success">{notice}</Notice>}
    {!confirm && changeStatus.isError && <Notice action={<Button variant="outline" size="small" onClick={() => {
      changeStatus.reset(); employees.refetch();
    }}>بارگذاری فهرست</Button>}>{changeStatus.error.message}</Notice>}
    <DataTable title="فهرست کاربران" icon={UsersRound} description="حساب‌های ثبت‌شدهٔ کارکنان" columns={columns}
      rows={employees.data?.items ?? []} rowKey={employee => employee.id} loading={employees.isPending} busy={employees.isFetching}
      error={employees.error?.message} onRetry={() => employees.refetch()} emptyText="کاربری پیدا نشد"
      emptyDescription="برای مشاهدهٔ کاربران دیگر، عبارت جست‌وجو یا فیلترها را تغییر دهید."
      pagination={employees.data && { page, pageSize, total: employees.data.totalCount, totalPages: employees.data.totalPages,
        onPage: setPage, onPageSize: size => { setPageSize(size); setPage(1); } }}
      toolbar={<form className="filter-form" onSubmit={applyFilters} key={filterVersion}>
        <SearchInput id="employee-search" name="search" label="نام یا ایمیل" placeholder="نام یا ایمیل کاربر…" defaultValue={filters.search} maxLength={100} />
        <Select name="role" label="نقش" defaultValue={filters.role}>
          <option value="">همهٔ نقش‌ها</option>{roles.map(role => <option key={role} value={role}>{roleLabels[role]}</option>)}
        </Select>
        <Select name="status" label="وضعیت" defaultValue={filters.status}>
          <option value="active">فعال</option><option value="inactive">غیرفعال</option><option value="all">همه</option>
        </Select>
        <div className="filter-actions"><Button type="submit" variant="outline" icon={Search}>جست‌وجو</Button>
          <Button variant="ghost" icon={X} onClick={clearFilters}>پاک‌کردن</Button></div>
      </form>} />
    {detailId && <Dialog title="جزئیات حساب کارمند" onClose={()=>setDetailId(null)} busy={changeStatus.isPending}>
      {detail.isFetching ? <p role="status">در حال دریافت اطلاعات کارمند…</p> :
        detail.error ? <Notice action={<Button onClick={()=>detail.refetch()}>تلاش دوباره</Button>}>{detail.error.message}</Notice> :
        detail.data && <>
          <h3>{detail.data.firstName} {detail.data.lastName}</h3>
          <p>ایمیل: <bdi>{detail.data.email}</bdi></p>
          <RoleBadges assigned={detail.data.roles}/>
          <p>وضعیت: {detail.data.isActive?"فعال":"غیرفعال"} · تاریخ ایجاد: {formatDate(detail.data.createdAt)}</p>
          <div className="form-actions"><Button onClick={()=>{setEditor({kind:"edit",employee:detail.data});setDetailId(null);}}>ویرایش</Button>
          {!detail.data.isActive && <Button pending={changeStatus.isPending} onClick={()=>changeStatus.mutate(detail.data)}>بازیابی</Button>}</div>
          {changeStatus.error && <Notice>{changeStatus.error.message}</Notice>}
        </>}
    </Dialog>}
    {editor && <EmployeeEditor editor={editor} close={() => setEditor(null)}
      saved={() => { setEditor(null); setNotice("اطلاعات کاربر ذخیره شد."); setPage(1); }} />}
    {confirm && <Dialog title="حذف کاربر" description={`با حذف حساب ${confirm.firstName} ${confirm.lastName}، دسترسی او قطع می‌شود و سوابق قبلی حفظ می‌شوند.`}
      onClose={closeConfirmation} busy={changeStatus.isPending}>
      {changeStatus.isError && <Notice action={<Button variant="outline" size="small" onClick={() => { closeConfirmation(); employees.refetch(); }}>بارگذاری فهرست</Button>}>
        {changeStatus.error.message}
      </Notice>}
      <div className="form-actions">
        <Button variant="danger" icon={Trash2} pending={changeStatus.isPending} onClick={() => changeStatus.mutate(confirm)}>تأیید حذف</Button>
        <Button variant="outline" disabled={changeStatus.isPending} onClick={closeConfirmation}>انصراف</Button>
      </div>
    </Dialog>}
  </div>;
}

function EmployeeEditor({ editor, close, saved }: { editor: Editor; close: () => void; saved: () => void }) {
  const employee = editor.kind === "edit" ? editor.employee : undefined;
  const { request, session } = useAuth();
  const cache = useQueryClient();
  const [error, setError] = useState("");
  const isSelf = employee?.id === session?.user.userId;
  const save = useMutation({
    mutationFn: (body: object) => request<Employee>(employee ? "/employees/" + employee.id : "/employees",
      { method: employee ? "PUT" : "POST", body: JSON.stringify(body) }),
    onSuccess: async () => { saved(); await cache.invalidateQueries({ queryKey: ["employees"] }); },
  });
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const firstName = String(data.get("firstName")).trim();
    const lastName = String(data.get("lastName")).trim();
    const email = String(data.get("email")).trim();
    const password = String(data.get("password") ?? "");
    const selected = data.getAll("roles");
    if (isSelf) selected.push("Admin");
    if (!firstName || !lastName) {
      setError("نام و نام خانوادگی را وارد کنید.");
      return;
    }
    if (!employee && (password.length < 8 || !/[A-Z]/.test(password) || !/[0-9]/.test(password))) {
      setError("رمز عبور باید حداقل هشت نویسه، یک حرف بزرگ انگلیسی و یک رقم داشته باشد.");
      return;
    }
    setError("");
    save.mutate({ firstName, lastName, email, roles: selected,
      ...(employee ? { version: employee.version } : { password }) });
  }

  return <Dialog title={employee ? "ویرایش کاربر" : "افزودن کاربر"}
    description={employee ? "مشخصات و نقش‌های این حساب را ویرایش کنید." : "مشخصات و نقش‌های حساب کارکنان را وارد کنید."}
    onClose={close} busy={save.isPending}>
    <form onSubmit={submit}>
      <fieldset className="form-grid" disabled={save.isPending}>
        <Input id="employee-first-name" label="نام" name="firstName" defaultValue={employee?.firstName} required maxLength={100} autoComplete="off" />
        <Input id="employee-last-name" label="نام خانوادگی" name="lastName" defaultValue={employee?.lastName} required maxLength={100} autoComplete="off" />
        <Input id="employee-email" label="ایمیل" name="email" type="email" dir="ltr" defaultValue={employee?.email}
          required maxLength={256} spellCheck={false} autoComplete="off" />
        {!employee && <Input id="employee-password" label="رمز عبور اولیه" name="password" type="password" dir="ltr" autoComplete="new-password" required />}
        <RolePicker assigned={employee?.roles ?? []} lockedRole={isSelf ? "Admin" : undefined} />
      </fieldset>
      {(error || save.error) && <Notice>{error || save.error?.message}</Notice>}
      <div className="form-actions">
        <Button type="submit" pending={save.isPending}>ذخیره</Button>
        <Button variant="outline" disabled={save.isPending} onClick={close}>انصراف</Button>
        {save.isError && <Button variant="ghost" onClick={() => { close(); cache.invalidateQueries({ queryKey: ["employees"] }); }}>بارگذاری فهرست</Button>}
      </div>
    </form>
  </Dialog>;
}
