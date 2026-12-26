import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import type { SortingState, ColumnFiltersState } from "@tanstack/react-table";
import { useAuth } from "@/features/auth/providers";
import type { Filter } from "@/lib/contracts";
import { genderLabels, normalizeSearch } from "@/lib/fa";
import { admissionStates, workflowStates } from "@/features/clinical/model";
import { parseDate } from "@internationalized/date";

export interface Meta {
  key:string; title:string; field:string; type:string;
  visible:boolean; sortable:boolean; filterable:boolean;
}
export const choices:Record<string,string[]> = {
  gender:genderLabels, admission:admissionStates, workflow:workflowStates,
  active:["غیرفعال","فعال"], boolean:["مخفی","نمایان"]
};

function filtersFor(meta: Meta, value:string): Filter[] {
  const col=meta.field;
  if(meta.type==="timestamp"){
    const day=parseDate(value);
    const start=(n:number)=>day.add({days:n}).toDate("Asia/Tehran").toISOString();
    return [{col,type:"greaterThanOrEqual",value:start(0)},{col,type:"lessThan",value:start(1)}];
  }
  if(meta.type==="text") return [{col,type:"contains",value:col==="nationalCode"?normalizeSearch(value):value}];
  return [{col,type:"equal",value:meta.type==="active" ? (+value?"active":"inactive") :
    meta.type==="boolean" ? !!+value : meta.type==="date" ? value : Number(value)}];
}

export function useGrid(id:string, reset?:(page:number)=>void){
  const {request}=useAuth();
  const schema=useQuery({queryKey:["table-schema"],staleTime:Infinity,
    queryFn:({signal})=>request<Record<string,Meta[]>>("/tables",{signal})});
  const columns=schema.data?.[id]??[];
  const [sorting,setSorting]=useState<SortingState>([]);
  const [filters,setFilters]=useState<ColumnFiltersState>([]);
  const sort=sorting.flatMap(s=>{
    const col=columns.find(c=>c.key===s.id && c.sortable);
    return col?[{col:col.field,direction:s.desc?"desc":"asc"}]:[];
  });
  const columnFilters=filters.flatMap(f=>{
    const col=columns.find(c=>c.key===f.id && c.filterable);
    return col?filtersFor(col,String(f.value)):[];
  });
  function employeeParams(params:URLSearchParams){
    if(sort.length)params.set("sort",sort.map(s=>s.col+":"+s.direction).join(","));
    for(const f of columnFilters){
      if(f.col==="status")params.set("status",String(f.value));
      else if(f.col==="createdAt")params.set(f.type==="lessThan"?"createdUntil":"createdFrom",String(f.value));
      else params.set(f.col+"Contains",String(f.value));
    }
  }
  return {id,columns,schema,sorting,filters,params:{sort,columnFilters},employeeParams,
    sortBy:(next:SortingState)=>{setSorting(next);reset?.(1);},
    filterBy:(next:ColumnFiltersState)=>{setFilters(next);reset?.(1);}};
}
