import { useReactTable, getCoreRowModel, getSortedRowModel, getFilteredRowModel, getPaginationRowModel,
  functionalUpdate, type Updater, type ColumnSizingState, type VisibilityState } from "@tanstack/react-table";
import { ArrowDown, ArrowUp, ArrowUpDown, GripVertical, Pin } from "lucide-react";
import { useGrid } from "./grid";
import { ExcelButton, GridFilters } from "./grid-tools";
import { useAuth } from "@/features/auth/providers";
import { formatDate, roleLabels } from "@/lib/fa";
import type { Role } from "@/lib/contracts";
type Prefs={order?:string[]; visibility?:VisibilityState; widths?:ColumnSizingState; pins?:string[]};
import { useId, useMemo, useRef, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight, RefreshCw, type LucideIcon } from "lucide-react";
import { persianDigits } from "@/lib/fa";
import { Button, Checkbox, Select, State } from "./primitives";

export type Column<T> = {
  key: string;
  value?: (row:T)=>unknown;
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

export function DataTable<T>({ grid: remote, tableId, title, icon: Icon, description, columns, rows, rowKey, toolbar, loading, busy, error, onRetry, emptyText, emptyDescription, pagination }: {
  grid?:ReturnType<typeof useGrid>; tableId?:string;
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
  const local = useGrid(tableId ?? remote?.id ?? "");
  const grid = remote ?? local;
  const {session}=useAuth();
  const storageKey="hospital.grid.v1."+session?.user.userId+"."+grid.id+"."+columns.map(c=>c.key).join(".");
  const [prefs,setPrefs]=useState<Prefs>(()=>{
    try {return JSON.parse(localStorage.getItem(storageKey)??"null")??{};} catch {return {};}
  });
  const [page,setPage]=useState({pageIndex:0,pageSize:10});
  const fields=grid.columns.filter(m=>columns.some(c=>c.key===m.key)).map(m=>
    m.field==="departmentName" && !session?.user.permissions.includes("departments.read")
      ? {...m,sortable:false,filterable:false}:m);
  const map=new Map(columns.map(c=>[c.key,c]));
  const tableRef=useRef<HTMLTableElement>(null);
  function save<K extends keyof Prefs>(key:K,update:Updater<NonNullable<Prefs[K]>>,initial:NonNullable<Prefs[K]>){
    const value=functionalUpdate(update,prefs[key]??initial);
    const next={...prefs,[key]:value};
    setPrefs(next);
    try {localStorage.setItem(storageKey,JSON.stringify(next));} catch { /* Optional preferences */ }
  }
  const defaults=Object.fromEntries(fields.map(c=>[c.key,c.visible]));
  const data=useMemo(()=>Array.from(rows),[rows]);
  // eslint-disable-next-line react-hooks/incompatible-library -- TanStack v8 exposes mutable table methods.
  const table=useReactTable<T>({
    data, getRowId:rowKey, getCoreRowModel:getCoreRowModel(),
    columns:fields.map(m=>({
      id:m.key,header:m.title,enableSorting:m.sortable,sortDescFirst:false,
      size:m.type==="display"?235:185,minSize:125,maxSize:600,
      accessorFn:(row:T)=>{
        const value=map.get(m.key)?.value?.(row)??(row as Record<string,unknown>)[m.field];
        return Array.isArray(value)?value.map(r=>roleLabels[r as Role]??r).join("، "):value;
      },
      sortingFn:(a,b,key)=>{
        const x=a.getValue(key), y=b.getValue(key);
        if(m.type==="timestamp")return Date.parse(String(x))-Date.parse(String(y));
        return String(x).localeCompare(String(y),"fa",{numeric:true});
      },
      filterFn:(row,key,v)=>{
        const raw=row.getValue(key);
        if(m.type==="boolean")return Number(raw)===Number(v);
        if(m.type==="timestamp")return formatDate(String(raw))===formatDate(v,true);
        return m.type==="text"?String(raw).toLowerCase().includes(String(v).toLowerCase()):String(raw)===String(v);
      }
    })),
    state:{sorting:grid.sorting,columnFilters:grid.filters,pagination:page,
      columnOrder:prefs.order??[],columnVisibility:prefs.visibility??defaults,
      columnSizing:prefs.widths??{},columnPinning:{right:prefs.pins??[],left:[]}},
    onColumnSizingChange:u=>save("widths",u,{}),
    onColumnVisibilityChange:u=>save("visibility",u,defaults),
    onSortingChange:u=>{grid.sortBy(functionalUpdate(u,grid.sorting));setPage({...page,pageIndex:0});},
    onColumnFiltersChange:u=>grid.filterBy(functionalUpdate(u,grid.filters)),
    columnResizeDirection:"rtl",columnResizeMode:"onEnd",
    manualFiltering:!!remote,manualSorting:!!remote,manualPagination:!!remote,
    autoResetPageIndex:false,onPaginationChange:setPage,
    getSortedRowModel:getSortedRowModel(),getFilteredRowModel:getFilteredRowModel(),getPaginationRowModel:getPaginationRowModel()
  });
  const count=table.getFilteredRowModel().rows.length;
  const pages=table.getPageCount();
  const index=Math.max(0,Math.min(page.pageIndex,pages-1));
  if(!remote && index!==page.pageIndex)setPage({...page,pageIndex:index});
  const pager=remote?pagination:{page:index+1,pageSize:page.pageSize,total:count,totalPages:pages,
    onPage:(n:number)=>setPage({...page,pageIndex:n-1}),onPageSize:(n:number)=>setPage({pageIndex:0,pageSize:n})};
  const visible=[...table.getRightVisibleLeafColumns().slice().reverse(),...table.getCenterVisibleLeafColumns()];
  const items=table.getRowModel().rows;
  function move(from:string,to:string){
    const ids=table.getAllLeafColumns().map(c=>c.id);
    const target=ids.indexOf(to);
    if(target<0||!ids.includes(from)||from===to)return;
    ids.splice(ids.indexOf(from),1);
    ids.splice(target,0,from);
    save("order",ids,[]);
  }
  const exportable=visible.map((c,i)=>["open","actions","details"].includes(c.id)?-1:i).filter(i=>i>=0);
  function exportRows(){
    const node=tableRef.current!;
    return [exportable.map(i=>String(visible[i].columnDef.header)),...Array.from(node.tBodies[0].rows,
      row=>exportable.map(i=>row.cells[i].innerText))];
  }
  const filterable=fields.filter(c=>c.filterable);
  if(grid.schema.isError)return <State kind="error" title="دریافت ستون‌ها ممکن نشد" action={<Button onClick={()=>grid.schema.refetch()}>تلاش دوباره</Button>}/>;
  if(grid.schema.isPending)return <State kind="loading" title="در حال دریافت ستون‌ها…"/>;
  if(!fields.length)return <State kind="error" title="تعریف جدول پیدا نشد"/>;
  return <section className="data-panel" aria-labelledby={id}>
    <header className="data-panel-header">
      <span className="table-heading-icon"><Icon size={20} aria-hidden /></span>
      <div><h2 id={id}>{title}</h2><p>{description}</p></div>
      <details className="column-picker">
        <summary>ستون‌ها</summary>
        <div>{table.getAllLeafColumns().map((c,i,all)=><div key={c.id} className="grid-choice">
          <Checkbox checked={c.getIsVisible()} disabled={visible.length===1&&c.getIsVisible()}
            onChange={()=>c.toggleVisibility()}>{String(c.columnDef.header)}</Checkbox>
          <button aria-label={"تثبیت "+c.columnDef.header} aria-pressed={!!prefs.pins?.includes(c.id)}
            onClick={()=>save("pins",prefs.pins?.includes(c.id)?prefs.pins.filter(k=>k!==c.id):[...prefs.pins??[],c.id],[])}><Pin size={16}/></button>
          <button disabled={!i} aria-label={"جلو بردن "+c.columnDef.header} onClick={()=>move(c.id,all[i-1].id)}>↑</button>
          <button disabled={i===all.length-1} aria-label={"عقب بردن "+c.columnDef.header} onClick={()=>move(c.id,all[i+1].id)}>↓</button>
        </div>)}
        <Button size="small" variant="ghost" onClick={()=>{setPrefs({});try{localStorage.removeItem(storageKey);}catch{ /* unavailable */ }}}>بازنشانی چیدمان</Button></div>
      </details>
      <ExcelButton title={title} read={exportRows} disabled={!items.length||!exportable.length||!!busy||!!error}/>
      <GridFilters grid={{...grid,filterBy:next=>{grid.filterBy(next);setPage({...page,pageIndex:0});}}} fields={filterable}/>
      {busy && !loading && <span className="refresh-indicator" role="status"><RefreshCw size={15} className="spinner" aria-hidden /> در حال به‌روزرسانی…</span>}
    </header>
    {toolbar && <div className="data-toolbar">{toolbar}</div>}
    <div aria-busy={loading || busy || undefined}>
      {loading ? <State kind="loading" title="در حال دریافت اطلاعات…" />
        : error ? <State kind="error" title="دریافت اطلاعات انجام نشد" description={error}
          action={onRetry && <Button variant="outline" icon={RefreshCw} onClick={onRetry}>تلاش دوباره</Button>} />
        : items.length ? <div className="table-scroll" tabIndex={0} role="region" aria-labelledby={id}>
          <table ref={tableRef} className="data-table grid-table" style={{width:table.getTotalSize()}}>
            <thead><tr>{visible.map(c=>{
              const header=table.getFlatHeaders().find(h=>h.column.id===c.id)!;
              const sorted=c.getIsSorted();
              const Icon=sorted==="asc"?ArrowUp:sorted==="desc"?ArrowDown:ArrowUpDown;
              return <th key={c.id} scope="col" style={{width:c.getSize(),right:c.getIsPinned()?c.getAfter("right"):undefined}} data-fixed={!!c.getIsPinned()}
                onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();move(e.dataTransfer.getData("text/plain"),c.id);}}
                aria-sort={sorted==="asc"?"ascending":sorted==="desc"?"descending":undefined}>
                <div className="grid-heading">
                  <span draggable onDragStart={e=>e.dataTransfer.setData("text/plain",c.id)} title="جابجایی ستون"><GripVertical size={15}/></span>
                  {c.getCanSort()?<button onClick={c.getToggleSortingHandler()} title="مرتب‌سازی چندستونه با Shift">
                    {String(c.columnDef.header)}<Icon size={15}/>{sorted&&grid.sorting.length>1&&persianDigits(c.getSortIndex()+1)}
                  </button>:String(c.columnDef.header)}
                </div>
                <span className="grid-resize" onMouseDown={header.getResizeHandler()} onTouchStart={header.getResizeHandler()}
                  onDoubleClick={()=>c.resetSize()} role="separator" aria-orientation="vertical" aria-label={"عرض "+c.columnDef.header}
                  tabIndex={0} aria-valuenow={c.getSize()} aria-valuemin={125} aria-valuemax={600}
                  onKeyDown={e=>{if(e.key==="ArrowLeft"||e.key==="ArrowRight"){
                    e.preventDefault();save("widths",{...prefs.widths,[c.id]:c.getSize()+(e.key==="ArrowLeft"?10:-10)},{});
                  }}}/>
              </th>;
            })}</tr></thead>
            <tbody>{items.map(row=><tr key={row.id}>{visible.map(c=>{
              const col=map.get(c.id)!;
              const Cell=col.rowHeader?"th":"td";
              return <Cell key={c.id} style={{right:c.getIsPinned()?c.getAfter("right"):undefined}} data-fixed={!!c.getIsPinned()} className={col.className}
                scope={col.rowHeader?"row":undefined}>{col.cell(row.original)}</Cell>;
            })}</tr>)}</tbody>
          </table>
        </div> : <State title={emptyText} description={emptyDescription} />}
    </div>
    {pager && !error && <TablePagination {...pager} busy={busy} rowCount={items.length} />}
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
