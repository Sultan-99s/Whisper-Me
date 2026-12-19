"use client";

import { useActionState, useEffect, useRef, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import type { ActionState } from "@/app/admin/actions";
import { toast } from "./Toaster";

type Action = (state: ActionState, fd: FormData) => Promise<ActionState>;

/** A form bound to an admin action. Shows the result message and can ask for confirmation first. */
export default function ActionForm(props: {
  action: Action;
  children: ReactNode;
  confirm?: string;
  className?: string;
  resetOnSuccess?: boolean;
}) {
  const [state, formAction] = useActionState(async (prev: ActionState, fd: FormData) => {
    const result = await props.action(prev, fd);
    if (result) toast(result);
    return result;
  }, null);
  const ref = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state?.ok && props.resetOnSuccess) ref.current?.reset();
  }, [state, props.resetOnSuccess]);

  return (
    <form
      ref={ref}
      action={formAction}
      className={props.className}
      onSubmit={(e) => {
        if (props.confirm && !window.confirm(props.confirm)) e.preventDefault();
      }}
    >
      {props.children}
    </form>
  );
}

export function Submit({ children, className = "btn-primary", name, value }: { children: ReactNode; className?: string; name?: string; value?: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={className} disabled={pending} name={name} value={value}>
      {pending ? "Working…" : children}
    </button>
  );
}
