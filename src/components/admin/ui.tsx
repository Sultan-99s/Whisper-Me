import type { AppointmentStatus, UrgentStatus } from "@prisma/client";
import type { ReactNode } from "react";

const statusStyle: Record<AppointmentStatus | UrgentStatus, string> = {
  PENDING: "bg-amber-100 text-amber-800",
  CONFIRMED: "bg-calm-100 text-calm-800",
  COMPLETED: "bg-slate-200 text-slate-700",
  CANCELLED: "bg-rose-100 text-rose-700",
  MISSED: "bg-orange-100 text-orange-800",
  EXPIRED: "bg-slate-100 text-slate-500",
  UNVERIFIED: "bg-slate-100 text-slate-500",
  NEW: "bg-rose-600 text-white",
  APPROVED: "bg-calm-100 text-calm-800",
  REPLIED: "bg-sky-100 text-sky-800",
};

export const statusLabel: Record<string, string> = {
  PENDING: "Awaiting code",
  CONFIRMED: "Confirmed",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
  MISSED: "Missed",
  EXPIRED: "Expired",
  NEW: "New",
  APPROVED: "Approved",
  REPLIED: "Replied",
  UNVERIFIED: "Unverified",
};

export function StatusBadge({ status }: { status: AppointmentStatus | UrgentStatus }) {
  return <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${statusStyle[status]}`}>{statusLabel[status]}</span>;
}

export function PageTitle({ children, actions }: { children: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-2xl font-bold text-calm-900">{children}</h1>
      {actions}
    </div>
  );
}

export function Panel({ title, children, className = "" }: { title?: string; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-2xl bg-surface p-5 shadow-sm ring-1 ring-slate-200/70 ${className}`}>
      {title && <h2 className="mb-4 font-semibold text-calm-900">{title}</h2>}
      {children}
    </section>
  );
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block text-sm">
      <span className="mb-1 block font-medium text-slate-700">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-slate-500">{hint}</span>}
    </label>
  );
}

export const smallInput =
  "w-full rounded-lg border border-slate-300 bg-surface px-3 py-2 text-sm focus:border-calm-600 focus:ring-2 focus:ring-calm-600/30 focus:outline-none";
export const smallBtn = "btn-primary px-3 py-2 text-sm rounded-lg";
export const ghostBtn = "btn px-3 py-2 text-sm rounded-lg bg-surface text-slate-700 ring-1 ring-slate-300 hover:bg-slate-50";
export const dangerBtn = "btn px-3 py-2 text-sm rounded-lg bg-surface text-rose-700 ring-1 ring-rose-200 hover:bg-rose-50";
