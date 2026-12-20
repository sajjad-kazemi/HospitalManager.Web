import { useId, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight, RefreshCw, type LucideIcon } from "lucide-react";
import { persianDigits } from "@/lib/fa";
import { Button, Checkbox, Select, State } from "./primitives";

export type Column<T> = {
  key: string;
  header: string;
  cell: (row: T) => ReactNode;
  rowHeader?: boolean;
  className?: string;
};

type Pagination = {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  onPage: (page: number) => void;
  onPageSize: (pageSize: number) => void;
};

export function DataTable<T>({ title, icon: Icon, description, columns, rows, rowKey, toolbar, loading, busy, error, onRetry, emptyText, emptyDescription, pagination }: {
  title: string;
  icon: LucideIcon;
  description: string;
  columns: readonly Column<T>[];
  rows: readonly T[];
  rowKey: (row: T) => string;
  toolbar?: ReactNode;
  loading?: boolean;
  busy?: boolean;
  error?: string;
  onRetry?: () => void;
  emptyText: string;
  emptyDescription?: string;
  pagination?: Pagination;
}) {
  const id = useId();
  const [hidden, setHidden] = useState<string[]>([]);
  const visible = columns.filter(column => !hidden.includes(column.key));
  return <section className="data-panel" aria-labelledby={id}>
    <header className="data-panel-header">
      <span className="table-heading-icon"><Icon size={20} aria-hidden /></span>
      <div><h2 id={id}>{title}</h2><p>{description}</p></div>
      <details className="column-picker">
        <summary>ستون‌ها</summary>
        <div>{columns.map(column => <Checkbox key={column.key} checked={!hidden.includes(column.key)}
          disabled={visible.length === 1 && visible[0].key === column.key}
          onChange={() => setHidden(previous => previous.includes(column.key)
            ? previous.filter(key => key !== column.key) : [...previous, column.key])}>{column.header}</Checkbox>)}</div>
      </details>
      {busy && !loading && <span className="refresh-indicator" role="status"><RefreshCw size={15} className="spinner" aria-hidden /> در حال به‌روزرسانی…</span>}
    </header>
    {toolbar && <div className="data-toolbar">{toolbar}</div>}
    <div aria-busy={loading || busy || undefined}>
      {loading ? <State kind="loading" title="در حال دریافت اطلاعات…" />
        : error ? <State kind="error" title="دریافت اطلاعات انجام نشد" description={error}
          action={onRetry && <Button variant="outline" icon={RefreshCw} onClick={onRetry}>تلاش دوباره</Button>} />
        : rows.length ? <div className="table-scroll" tabIndex={0} role="region" aria-labelledby={id}>
          <table className="data-table">
            <thead><tr>{visible.map(column => <th key={column.key} scope="col" className={column.className}>{column.header}</th>)}</tr></thead>
            <tbody>{rows.map(row => <tr key={rowKey(row)}>{visible.map(column => {
              const Cell = column.rowHeader ? "th" : "td";
              return <Cell key={column.key} scope={column.rowHeader ? "row" : undefined} className={column.className}>{column.cell(row)}</Cell>;
            })}</tr>)}</tbody>
          </table>
        </div> : <State title={emptyText} description={emptyDescription} />}
    </div>
    {pagination && !error && <TablePagination {...pagination} busy={busy} rowCount={rows.length} />}
  </section>;
}

function TablePagination({ page, pageSize, total, totalPages, onPage, onPageSize, busy, rowCount }: Pagination & { busy?: boolean; rowCount: number }) {
  const end = Math.min(total, (page - 1) * pageSize + rowCount);
  const start = rowCount ? (page - 1) * pageSize + 1 : 0;
  return <footer className="data-pagination">
    <Select label="ردیف در صفحه" value={pageSize} onChange={event => onPageSize(Number(event.target.value))}>
      {[10, 20, 50].map(size => <option key={size} value={size}>{persianDigits(size)}</option>)}
    </Select>
    <span className="pagination-range" aria-live="polite">
      {rowCount > 0 && <>{persianDigits(start)} تا {persianDigits(end)} از </>}{persianDigits(total)} نتیجه
    </span>
    <nav className="pagination-buttons" aria-label="صفحه‌بندی جدول">
      <Button variant="outline" size="icon" aria-label="صفحهٔ قبلی" icon={ChevronRight} disabled={page <= 1 || busy} onClick={() => onPage(page - 1)} />
      <span aria-live="polite">{persianDigits(page)} از {persianDigits(Math.max(1, totalPages))}</span>
      <Button variant="outline" size="icon" aria-label="صفحهٔ بعدی" icon={ChevronLeft} disabled={page >= totalPages || busy} onClick={() => onPage(page + 1)} />
    </nav>
  </footer>;
}
