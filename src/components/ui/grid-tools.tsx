import { useId, useState } from "react";
import { Download, ListFilter } from "lucide-react";
import { choices, type Meta, type useGrid } from "./grid";
import { Button, Select } from "./primitives";
import { PersianDateField } from "./persian-date-field";

export function GridFilters({grid, fields}:{grid:ReturnType<typeof useGrid>;fields:Meta[]}) {
  const id=useId();
  const [open,setOpen]=useState(false);
  return <>
    <Button variant="outline" size="small" icon={ListFilter} aria-expanded={open}
      onClick={()=>setOpen(!open)}>فیلتر ستون‌ها {grid.filters.length || ""}</Button>
    {open && <form className="grid-filters" key={JSON.stringify(grid.filters)} onSubmit={event=>{
      event.preventDefault();
      const form=new FormData(event.currentTarget);
      grid.filterBy(fields.flatMap(c=>{
        const value=String(form.get(c.key)??"").trim();
        return value?[{id:c.key,value}]:[];
      }));
    }}>
      {fields.map(c=>{
        const current=String(grid.filters.find(f=>f.id===c.key)?.value??"");
        if(choices[c.type]) return <Select key={c.key} name={c.key} label={c.title} defaultValue={current}>
          <option value="">همه</option>
          {choices[c.type].map((v,i)=><option key={i} value={i}>{v}</option>)}</Select>;
        if(c.type==="date"||c.type==="timestamp") return <PersianDateField key={c.key}
          name={c.key} id={id+c.key} label={c.title} initialValue={current}/>;
        return <label className="field" key={c.key}><span className="field-label">{c.title}</span>
          <input type={c.type==="number"?"number":"search"} maxLength={200} name={c.key} defaultValue={current}/></label>;
      })}
      <Button type="submit">اعمال فیلتر ستون‌ها</Button>
      <Button type="button" variant="ghost" onClick={()=>{grid.filterBy([]);setOpen(false);}}>پاک کردن</Button>
    </form>}
  </>;
}

export function ExcelButton({title,read,disabled}:{title:string;read:()=>string[][];disabled:boolean}){
  const [state,setState]=useState("");
  async function download(){
    setState("busy");
    try {
      const rows=read();
      const {Workbook}=await import("exceljs");
      const book=new Workbook();
      const sheet=book.addWorksheet("گزارش",{views:[{rightToLeft:true,state:"frozen",ySplit:1}]});
      sheet.addRows(rows);
      sheet.columns.forEach(column=>{column.width=26;});
      sheet.getRow(1).font={bold:true,color:{argb:"FFFFFFFF"}};
      sheet.getRow(1).fill={type:"pattern",pattern:"solid",fgColor:{argb:"FF0A6A60"}};
      const url=URL.createObjectURL(new Blob([await book.xlsx.writeBuffer()],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"}));
      const link=document.createElement("a");
      link.href=url;link.download=title+".xlsx";link.click();
      setTimeout(()=>URL.revokeObjectURL(url),30000);
      setState("");
    } catch {setState("error");}
  }
  return <><Button variant="outline" size="small" icon={Download} disabled={disabled||state==="busy"} onClick={download}>
    {state==="busy"?"در حال ساخت…":"اکسل این صفحه"}</Button>
    {state==="error"&&<span role="alert">ساخت فایل ممکن نشد.</span>}</>;
}
