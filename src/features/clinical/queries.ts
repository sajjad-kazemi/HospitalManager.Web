import { useGrid } from "@/components/ui/grid";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/features/auth/providers";
import type { Page } from "@/lib/contracts";

export function usePermissions() {
  const { session } = useAuth();
  return (...keys: string[]) => keys.some(key => session?.user.permissions.includes(key));
}
export function useResource<T>(path: string, enabled = true) {
  const { request } = useAuth();
  return useQuery({ queryKey:["clinical", path], enabled, queryFn: ({signal}) => request<T>(path,{signal}) });
}
export function useRelatedList<T>(resource: string, field: string, id: string, enabled = true) {
  const { request } = useAuth();
  const [page,setPage] = useState(1);
  const [pageSize,setSize] = useState(10);
  const grid = useGrid(resource, setPage);
  const query = useQuery({ enabled, queryKey:["clinical",resource,field,id,page,pageSize,grid.params],
    queryFn: ({signal}) => request<Page<T>>("/"+resource+"/search",{method:"POST",signal,
      body: JSON.stringify({pageNumber:page,pageSize,...grid.params,filters:[{col:field,type:"equal",value:id}]})}) });
  const pagination = query.data && {page,pageSize,total:query.data.totalCount,totalPages:query.data.totalPages,
    onPage:setPage,onPageSize:(size:number)=>{setSize(size);setPage(1);}};
  return {grid,rows:query.data?.items ?? [], loading:query.isPending, busy:query.isFetching,
    error:query.error?.message,onRetry:()=>query.refetch(),pagination};
}

export interface Progress {
  patientId:string; admissionId:string; hasMedicalRecord:boolean; isActive:boolean;
  hasPendingRequest:boolean; transferId:string|null; dischargeId:string|null;
}

export function useProgress(ids:string[]) {
  const {request}=useAuth();
  const can=usePermissions();
  return useQuery({
    queryKey:["clinical","open-progress",ids],
    enabled:ids.length>0 && can("admissions.read"),
    staleTime:0,
    queryFn:({signal})=>request<Progress[]>("/admissions/open-progress",{
      method:"POST",body:JSON.stringify(ids),signal
    }),
  });
}
