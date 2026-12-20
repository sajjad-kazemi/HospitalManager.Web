"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import { Button } from "./primitives";

export function Dialog({ title, description, children, onClose, busy }: {
  title: string; description?: string; children: ReactNode; onClose: () => void; busy?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const element = ref.current;
    element?.showModal();
    return () => { element?.close(); };
  }, []);
  return <dialog ref={ref} className="dialog" aria-labelledby={id} aria-describedby={description ? id + "-description" : undefined}
    onCancel={event => { event.preventDefault(); if (!busy) onClose(); }}>
    <header className="dialog-header">
      <div><h2 id={id}>{title}</h2>{description && <p id={id + "-description"}>{description}</p>}</div>
      <Button variant="ghost" size="icon" icon={X} aria-label="بستن" disabled={busy} onClick={onClose} />
    </header>
    <div className="dialog-body">{children}</div>
  </dialog>;
}
