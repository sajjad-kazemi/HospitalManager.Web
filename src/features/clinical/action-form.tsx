"use client";
import { useState, type FormEvent, type ReactNode } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/features/auth/providers";
import { Button, Notice } from "@/components/ui/primitives";
import { Dialog } from "@/components/ui/dialog";

export function ActionForm({ variant="primary", label, path, payload, children, description, onSaved, method="POST" }: {
  variant?:"outline"|"primary"|"danger"; label:string; path:string; payload?:(data:FormData)=>object; children?:ReactNode;
  method?:"POST"|"PUT"; description?:string; onSaved?:(id:string)=>void;
}) {
  const [open,setOpen]=useState(false);
  const { request }=useAuth();
  const cache=useQueryClient();
  const save=useMutation({ mutationFn:(data:FormData)=>request<{id:string}>(path,{method,body:payload ? JSON.stringify(payload(data)) : undefined}),
    onSuccess:async result=>{
      await Promise.all(["clinical","patients"].map(key=>cache.invalidateQueries({queryKey:[key]})));
      setOpen(false);
      onSaved?.(result.id);
    } });
  function submit(e:FormEvent<HTMLFormElement>) {e.preventDefault(); save.mutate(new FormData(e.currentTarget));}
  return <><Button variant={variant} onClick={()=>{save.reset();setOpen(true);}}>{label}</Button>
    {open && <Dialog title={label} description={description} busy={save.isPending} onClose={()=>setOpen(false)}>
      <form onSubmit={submit}><fieldset disabled={save.isPending} className="form-grid">{children}</fieldset>
        {save.error && <Notice>{save.error.message}</Notice>}
        <div className="form-actions"><Button type="submit" variant={variant} pending={save.isPending}>{label}</Button>
          <Button variant="outline" disabled={save.isPending} onClick={()=>setOpen(false)}>انصراف</Button></div>
      </form></Dialog>}</>;
}
