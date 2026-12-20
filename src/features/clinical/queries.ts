import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/features/auth/providers";
import type { Page, Role } from "@/lib/contracts";

export function usePermissions() {
  const { session } = useAuth();
  return (...roles: Role[]) => !!session?.user.roles.some(role => role === "Admin" || roles.includes(role));
}
export function useResource<T>(path: string, enabled = true) {
  const { request } = useAuth();
  return useQuery({ queryKey:["clinical", path], enabled, queryFn: ({signal}) => request<T>(path,{signal}) });
}
export function useRelatedList<T>(resource: string, field: string, id: string) {
  const { request } = useAuth();
  const [page,setPage] = useState(1);
  const [pageSize,setSize] = useState(10);
  const query = useQuery({ queryKey:["clinical",resource,field,id,page,pageSize],
    queryFn: ({signal}) => request<Page<T>>("/"+resource+"/search",{method:"POST",signal,
      body: JSON.stringify({pageNumber:page,pageSize,filters:[{col:field,type:"equal",value:id}]})}) });
  const pagination = query.data && {page,pageSize,total:query.data.totalCount,totalPages:query.data.totalPages,
    onPage:setPage,onPageSize:(size:number)=>{setSize(size);setPage(1);}};
  return {rows:query.data?.items ?? [], loading:query.isPending, busy:query.isFetching,
    error:query.error?.message,onRetry:()=>query.refetch(),pagination};
}
