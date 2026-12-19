import { connection } from "next/server";
import Link from "next/link";
import { PageTitle, Panel, StatusBadge } from "@/components/admin/ui";
import { prisma } from "@/lib/db";
import { addDays, DAY_MS, dhakaToUtc, formatDateTime, formatTime, todayInDhaka } from "@/lib/time";

export const instant = false;

export default async function Dashboard() {
  await connection(); // always render at request time
  const now = new Date();
  const today = todayInDhaka();
  const dayStart = dhakaToUtc(today);
  const dayEnd = dhakaToUtc(addDays(today, 1));
  const weekEnd = new Date(now.getTime() + 7 * DAY_MS);
  const monthStart = dhakaToUtc(`${today.slice(0, 7)}-01`);
  const free = { none: { OR: [{ status: "CONFIRMED" as const }, { status: "PENDING" as const, holdExpiresAt: { gt: now } }] } };

  const [todayAppts, upcoming, newUrgent, openSlots, completed, missed, urgentList, next] = await Promise.all([
    prisma.appointment.findMany({
      where: { startsAt: { gte: dayStart, lt: dayEnd }, status: { in: ["CONFIRMED", "COMPLETED", "MISSED"] } },
      orderBy: { startsAt: "asc" },
    }),
    prisma.appointment.count({ where: { status: "CONFIRMED", startsAt: { gt: now, lt: weekEnd } } }),
    prisma.urgentRequest.count({ where: { status: "NEW" } }),
    prisma.slot.count({ where: { enabled: true, startsAt: { gt: now, lt: weekEnd }, appointments: free } }),
    prisma.appointment.count({ where: { status: "COMPLETED", startsAt: { gte: monthStart } } }),
    prisma.appointment.count({ where: { status: "MISSED", startsAt: { gte: monthStart } } }),
    prisma.urgentRequest.findMany({ where: { status: "NEW" }, orderBy: { createdAt: "asc" }, take: 5 }),
    prisma.appointment.findMany({ where: { status: "CONFIRMED", startsAt: { gte: dayEnd } }, orderBy: { startsAt: "asc" }, take: 6 }),
  ]);

  const stats = [
    { label: "Today", value: todayAppts.length, href: `/admin/appointments?from=${today}&to=${today}` },
    { label: "Next 7 days", value: upcoming, href: "/admin/appointments?status=CONFIRMED" },
    { label: "New urgent", value: newUrgent, href: "/admin/urgent", alert: newUrgent > 0 },
    { label: "Open slots (7 days)", value: openSlots, href: "/admin/slots" },
    { label: "Completed this month", value: completed, href: "/admin/appointments?status=COMPLETED" },
    { label: "Missed this month", value: missed, href: "/admin/appointments?status=MISSED" },
  ];

  return (
    <div>
      <PageTitle>Dashboard</PageTitle>
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-6">
        {stats.map((s) => (
          <Link
            key={s.label}
            href={s.href}
            className={`rounded-2xl p-4 shadow-sm ring-1 transition-colors ${s.alert ? "bg-rose-50 ring-rose-200 hover:bg-rose-100" : "bg-surface ring-slate-200/70 hover:bg-calm-50"}`}
          >
            <p className={`text-3xl font-bold ${s.alert ? "text-rose-700" : "text-calm-800"}`}>{s.value}</p>
            <p className="mt-1 text-xs text-slate-600">{s.label}</p>
          </Link>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Today's appointments">
          {todayAppts.length === 0 ? (
            <p className="text-sm text-slate-500">No appointments today.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {todayAppts.map((a) => (
                <li key={a.id}>
                  <Link href={`/admin/appointments/${a.id}`} className="flex items-center justify-between gap-3 py-2.5 hover:text-calm-700">
                    <span className="w-20 font-medium tabular-nums">{formatTime(a.startsAt, "en")}</span>
                    <span className="min-w-0 flex-1 truncate text-sm text-slate-600">{a.email}</span>
                    {!a.meetingLink && a.status === "CONFIRMED" && <span className="text-xs text-amber-700">No link</span>}
                    <StatusBadge status={a.status} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Urgent requests waiting">
          {urgentList.length === 0 ? (
            <p className="text-sm text-slate-500">Nothing waiting.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {urgentList.map((r) => (
                <li key={r.id} className="py-2.5">
                  <Link href="/admin/urgent" className="block hover:text-calm-700">
                    <p className="line-clamp-2 text-sm text-slate-800">{r.reason}</p>
                    <p className="mt-1 text-xs text-slate-500">{formatDateTime(r.createdAt, "en")}</p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Coming up" className="lg:col-span-2">
          {next.length === 0 ? (
            <p className="text-sm text-slate-500">No upcoming confirmed appointments after today.</p>
          ) : (
            <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {next.map((a) => (
                <li key={a.id}>
                  <Link href={`/admin/appointments/${a.id}`} className="block rounded-xl bg-sand-100 p-3 hover:bg-calm-50">
                    <p className="font-medium">{formatDateTime(a.startsAt, "en")}</p>
                    <p className="truncate text-sm text-slate-600">{a.email}</p>
                    {!a.meetingLink && <p className="text-xs text-amber-700">Meeting link not added yet</p>}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}
