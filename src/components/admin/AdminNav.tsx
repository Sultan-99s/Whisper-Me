"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/appointments", label: "Appointments" },
  { href: "/admin/slots", label: "Time slots" },
  { href: "/admin/urgent", label: "Urgent requests" },
  { href: "/admin/settings", label: "Settings" },
];

export default function AdminNav({ urgentCount }: { urgentCount: number }) {
  const pathname = usePathname();
  return (
    <nav className="flex gap-1 overflow-x-auto md:flex-col">
      {links.map((l) => {
        const active = l.href === "/admin" ? pathname === "/admin" : pathname.startsWith(l.href);
        return (
          <Link
            key={l.href}
            href={l.href}
            className={`flex shrink-0 items-center justify-between gap-3 rounded-lg px-3 py-2 text-sm font-medium ${
              active ? "bg-calm-700 text-white" : "text-slate-700 hover:bg-calm-50"
            }`}
          >
            {l.label}
            {l.href === "/admin/urgent" && urgentCount > 0 && (
              <span className={`rounded-full px-2 text-xs ${active ? "bg-surface text-rose-700" : "bg-rose-600 text-white"}`}>{urgentCount}</span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
