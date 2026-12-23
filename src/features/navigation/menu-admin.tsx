"use client";

import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { LayoutList, ListTree, LockKeyhole, Pencil, Plus, RefreshCw, Search, X } from "lucide-react";
import { type MenuDestination, type MenuItem } from "@/lib/contracts";
import { normalizeSearch, persianDigits } from "@/lib/fa";
import { useAuth } from "@/features/auth/providers";
import { DataTable, type Column } from "@/components/ui/data-table";
import { Dialog } from "@/components/ui/dialog";
import { Badge, Button, Checkbox, Input, Notice, PageHeader, SearchInput, Select, State, StatusBadge } from "@/components/ui/primitives";
import { RoleBadges, RolePicker } from "@/components/ui/role-controls";

const destinationLabels: Record<string, string> = {
  "/admissions": "پذیرش‌ها", "/transfers": "انتقال‌ها", "/discharges": "ترخیص‌ها", "/departments": "بخش‌های بیمارستان",
  "/patients": "بیماران", "/admin/permissions": "مدیریت دسترسی‌ها", "/admin/users": "مدیریت کاربران", "/admin/menu": "مدیریت منو",
};

export function MenuAdmin() {
  const { request } = useAuth();
  const [notice, setNotice] = useState("");
  const [editor, setEditor] = useState<MenuItem | "new" | null>(null);
  const [search, setSearch] = useState("");
  const [visibility, setVisibility] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [filterVersion, setFilterVersion] = useState(0);
  const items = useQuery({ queryKey: ["menu-admin"], queryFn: ({ signal }) =>
    request<MenuItem[]>("/admin/menu-items", { signal }) });
  const filtered = (items.data ?? []).filter(item =>
    (!search || item.title.toLocaleLowerCase("fa").includes(search) || item.path.includes(search)) &&
    (!visibility || item.isVisible === (visibility === "visible"))
  );
  const totalPages = Math.ceil(filtered.length / pageSize);
  const currentPage = Math.min(page, Math.max(1, totalPages));

  const columns: Column<MenuItem>[] = [
    { key: "title", header: "عنوان", rowHeader: true, cell: item => <span className="table-person">
      {item.title}{item.isProtected && <Badge><LockKeyhole size={13} aria-hidden /> ثابت</Badge>}
    </span> },
    { key: "path", header: "صفحهٔ مقصد", cell: item => <span className="table-stack">
      <strong>{destinationLabels[item.path] ?? item.path}</strong><bdi className="muted">{item.path}</bdi>
    </span> },
    { key: "order", header: "ترتیب", className: "numeric", cell: item => persianDigits(item.sortOrder) },
    { key: "roles", header: "نقش‌ها", cell: item => <RoleBadges assigned={item.roles} /> },
    { key: "visible", header: "نمایش", cell: item => <StatusBadge active={item.isVisible} activeLabel="نمایان" inactiveLabel="پنهان" /> },
    { key: "actions", header: "عملیات", className: "action-cell", cell: item =>
      <Button variant="ghost" size="small" icon={Pencil} onClick={() => setEditor(item)}>ویرایش</Button> },
  ];

  function apply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setSearch(normalizeSearch(String(data.get("search"))).toLocaleLowerCase("fa"));
    setVisibility(String(data.get("visibility")));
    setPage(1);
  }
  function clear() {
    setSearch("");
    setVisibility("");
    setPage(1);
    setFilterVersion(version => version + 1);
  }

  return <div className="page-content">
    <PageHeader title="مدیریت منو" description="گزینه‌های منوی کناری، ترتیب نمایش و نقش‌های مجاز را تنظیم کنید." icon={ListTree}
      action={<Button icon={Plus} disabled={!items.isSuccess} onClick={() => setEditor("new")}>افزودن گزینهٔ منو</Button>} />
    {notice && <Notice tone="success">{notice}</Notice>}
    <DataTable title="گزینه‌های منو" icon={LayoutList} description="پیوندهای قابل نمایش در منوی سامانه" columns={columns}
      rows={filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize)} rowKey={item => item.id}
      loading={items.isPending} busy={items.isFetching} error={items.error?.message} onRetry={() => items.refetch()}
      emptyText="گزینه‌ای پیدا نشد" emptyDescription="عبارت جست‌وجو یا وضعیت نمایش را تغییر دهید."
      pagination={items.data && { page: currentPage, pageSize, total: filtered.length, totalPages,
        onPage: setPage, onPageSize: size => { setPageSize(size); setPage(1); } }}
      toolbar={<form className="filter-form" onSubmit={apply} key={filterVersion}>
        <SearchInput id="menu-search" name="search" label="عنوان یا مسیر" placeholder="عنوان گزینه یا مسیر صفحه…" maxLength={100} />
        <Select name="visibility" label="وضعیت نمایش">
          <option value="">همه</option><option value="visible">نمایان</option><option value="hidden">پنهان</option>
        </Select>
        <div className="filter-actions"><Button type="submit" variant="outline" icon={Search}>جست‌وجو</Button>
          <Button variant="ghost" icon={X} onClick={clear}>پاک‌کردن</Button></div>
      </form>} />
    {editor && <MenuEditor item={editor === "new" ? undefined : editor} close={() => setEditor(null)}
      saved={() => { setNotice(editor === "new" ? "گزینهٔ جدید منو اضافه شد." : "تنظیمات منو ذخیره شد."); setEditor(null); }} />}
  </div>;
}

function MenuEditor({ item, close, saved }: { item?: MenuItem; close: () => void; saved: () => void }) {
  const { request } = useAuth();
  const cache = useQueryClient();
  const [error, setError] = useState("");
  const isProtected = item?.isProtected ?? false;
  const destinations = useQuery({
    queryKey: ["menu-destinations"], enabled: !item,
    queryFn: ({ signal }) => request<MenuDestination[]>("/admin/menu-items/destinations", { signal }),
  });
  const save = useMutation({
    mutationFn: (data: FormData) => {
      const fields = {
        title: String(data.get("title")).trim(), sortOrder: Number(data.get("sortOrder")),
        isVisible: isProtected || data.has("visible"), roles: isProtected ? ["Admin"] : data.getAll("roles"),
      };
      return item
        ? request<MenuItem>("/admin/menu-items/" + item.id, { method: "PUT", body: JSON.stringify({ ...fields, version: item.version }) })
        : request<MenuItem>("/admin/menu-items", { method: "POST", body: JSON.stringify({ ...fields, destination: data.get("destination") }) });
    },
    onSuccess: async () => {
      await Promise.all([cache.invalidateQueries({ queryKey: ["menu"] }), cache.invalidateQueries({ queryKey: ["menu-admin"] })]);
      saved();
    },
  });
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setError("");
    if (!String(data.get("title")).trim()) {
      setError("عنوان گزینه را وارد کنید.");
      return;
    }
    if (!isProtected && data.has("visible") && data.getAll("roles").length === 0) {
      setError("برای گزینهٔ قابل نمایش، دست‌کم یک نقش انتخاب کنید.");
      return;
    }
    save.mutate(data);
  }

  return <Dialog title={item ? "ویرایش گزینهٔ منو" : "گزینهٔ جدید منو"}
    description={item ? destinationLabels[item.path] ?? item.path : "صفحهٔ مقصد و نقش‌هایی را که باید پیوند را ببینند انتخاب کنید."}
    onClose={close} busy={save.isPending}>
    {!item && !destinations.data ? <State kind={destinations.isError ? "error" : "loading"}
      title={destinations.isError ? "دریافت مقصدها انجام نشد" : "در حال دریافت صفحه‌های مقصد…"}
      description={destinations.error?.message}
      action={destinations.isError && <Button variant="outline" icon={RefreshCw} onClick={() => destinations.refetch()}>تلاش دوباره</Button>} />
    : <form onSubmit={submit}>
      <fieldset disabled={save.isPending} className="form-grid">
        <Input id="menu-title" label="عنوان" name="title" defaultValue={item?.title} required maxLength={100} autoComplete="off" />
        {!item && <Select label="صفحهٔ مقصد" name="destination" defaultValue="" required>
          <option value="" disabled>انتخاب کنید</option>
          {destinations.data?.map(target => <option key={target.id} value={target.id}>{destinationLabels[target.path] ?? target.path}</option>)}
        </Select>}
        <Input id="menu-order" label="ترتیب نمایش" name="sortOrder" type="number" dir="ltr"
          defaultValue={item?.sortOrder ?? 40} min={0} max={9999} required />
        <Checkbox name="visible" defaultChecked={item?.isVisible ?? true} disabled={isProtected}>نمایش در منو</Checkbox>
        <RolePicker assigned={item?.roles ?? ["Admin"]} disabled={isProtected} />
      </fieldset>
      {isProtected && <Notice tone="info">این گزینه همیشه برای مدیر سامانه فعال است.</Notice>}
      {(error || save.error) && <Notice>{error || save.error?.message}</Notice>}
      <div className="form-actions">
        <Button type="submit" pending={save.isPending}>{item ? "ذخیره" : "افزودن"}</Button>
        <Button variant="outline" disabled={save.isPending} onClick={close}>انصراف</Button>
        {item && save.isError && <Button variant="ghost" onClick={() => { close(); cache.invalidateQueries({ queryKey: ["menu-admin"] }); }}>بارگذاری تنظیمات فعلی</Button>}
      </div>
    </form>}
  </Dialog>;
}
