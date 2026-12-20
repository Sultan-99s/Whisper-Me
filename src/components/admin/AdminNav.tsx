"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

// Scheduling and stranger chat are separate sections.
const sections = [
  {
    title: "Counseling",
    links: [
      { href: "/admin", label: "Dashboard" },
      { href: "/admin/appointments", label: "Appointments" },
      { href: "/admin/slots", label: "Time slots" },
      { href: "/admin/urgent", label: "Urgent requests" },
      { href: "/admin/feedback", label: "Feedback" },
      { href: "/admin/settings", label: "Settings" },
    ],
  },
  {
    title: "Stranger chat",
    links: [
      { href: "/admin/chat", label: "Overview & settings" },
      { href: "/admin/chat/reports", label: "Reports" },
      { href: "/admin/chat/blocks", label: "Blocks" },
    ],
  },
];
const EXACT = new Set(["/admin", "/admin/chat"]);

export default function AdminNav({ urgentCount, chatReportCount, feedbackCount }: { urgentCount: number; chatReportCount: number; feedbackCount: number }) {
  const pathname = usePathname();
  const counts: Record<string, number> = { "/admin/urgent": urgentCount, "/admin/chat/reports": chatReportCount, "/admin/feedback": feedbackCount };
  const badge = (href: string) => counts[href] ?? 0;
  return (
    <nav className="flex gap-4 overflow-x-auto md:flex-col">
      {sections.map((section) => (
        <div key={section.title} className="flex shrink-0 gap-1 md:flex-col">
          <p className="hidden px-3 pb-1 text-xs font-semibold uppercase tracking-wide text-slate-400 md:block">{section.title}</p>
          {section.links.map((l) => {
            const active = EXACT.has(l.href) ? pathname === l.href : pathname.startsWith(l.href);
            return (
              <Link
                key={l.href}
                href={l.href}
                className={`flex shrink-0 items-center justify-between gap-3 rounded-lg px-3 py-2 text-sm font-medium ${
                  active ? "bg-calm-700 text-white" : "text-slate-700 hover:bg-calm-50"
                }`}
              >
                {l.label}
                {badge(l.href) > 0 && (
                  <span className={`rounded-full px-2 text-xs ${active ? "bg-surface text-rose-700" : "bg-rose-600 text-white"}`}>{badge(l.href)}</span>
                )}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}
