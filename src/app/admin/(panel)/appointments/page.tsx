import { connection } from "next/server";
import Link from "next/link";
import { deleteOldAppointmentsAction } from "@/app/admin/actions";
import ActionForm, { Submit } from "@/components/admin/ActionForm";
import { dangerBtn, ghostBtn, PageTitle, Panel, smallInput, StatusBadge, statusLabel } from "@/components/admin/ui";
import { apptWhere, first, parseApptFilters } from "@/lib/admin-data";
import { prisma } from "@/lib/db";
import { addDays, dhakaParts, dhakaToUtc, formatDate, formatTime, todayInDhaka } from "@/lib/time";

export const instant = false;

const STATUSES = ["PENDING", "CONFIRMED", "COMPLETED", "MISSED", "CANCELLED", "EXPIRED"];

export default async function AppointmentsPage({ searchParams }: PageProps<"/admin/appointments">) {
  await connection(); // always render at request time
  const sp = await searchParams;
  const f = parseApptFilters(sp);
  const view = first(sp.view) === "calendar" ? "calendar" : "table";
  const qs = new URLSearchParams(Object.entries(f).filter(([, v]) => v));
  const withView = (v: string) => `/admin/appointments?${new URLSearchParams({ ...Object.fromEntries(qs), view: v })}`;

  return (
    <div>
      <PageTitle
        actions={
          <div className="flex gap-2">
            <div className="flex rounded-lg bg-surface p-1 ring-1 ring-slate-200">
              {(["table", "calendar"] as const).map((v) => (
                <Link key={v} href={withView(v)} className={`rounded-md px-3 py-1.5 text-sm ${view === v ? "bg-calm-700 text-white" : "text-slate-600"}`}>
                  {v === "table" ? "Table" : "Calendar"}
                </Link>
              ))}
            </div>
            <a href={`/api/admin/export?${qs}`} className={ghostBtn}>
              Export CSV
            </a>
          </div>
        }
      >
        Appointments
      </PageTitle>

      <Panel className="mb-4">
        <form className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5" action="/admin/appointments">
          <input type="hidden" name="view" value={view} />
          <input name="q" defaultValue={f.q} placeholder="Search email" className={`${smallInput} lg:col-span-2`} />
          <select name="status" defaultValue={f.status} className={smallInput}>
            <option value="">All except expired</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {statusLabel[s]}
              </option>
            ))}
            <option value="ALL">Everything</option>
          </select>
          <div className="flex gap-2 lg:col-span-2">
            <input type="date" name="from" defaultValue={f.from} className={smallInput} aria-label="From date" />
            <input type="date" name="to" defaultValue={f.to} className={smallInput} aria-label="To date" />
          </div>
          <div className="flex gap-2 sm:col-span-2 lg:col-span-5">
            <button className="btn-primary rounded-lg px-4 py-2 text-sm">Apply</button>
            <Link href={`/admin/appointments?view=${view}`} className={ghostBtn}>
              Clear
            </Link>
            <Link href={`/admin/appointments?view=${view}&from=${todayInDhaka()}&to=${todayInDhaka()}`} className={ghostBtn}>
              Today
            </Link>
            <Link href={`/admin/appointments?view=${view}&status=CONFIRMED&from=${todayInDhaka()}`} className={ghostBtn}>
              Upcoming
            </Link>
          </div>
        </form>
      </Panel>

      {view === "table" ? <Table filters={f} /> : <Calendar month={first(sp.month)} filters={f} />}

      <Panel title="Delete old data" className="mt-6">
        <ActionForm action={deleteOldAppointmentsAction} confirm="Permanently delete these old appointments?" className="flex flex-wrap items-center gap-2 text-sm">
          <span>Delete finished appointments older than</span>
          <input type="number" name="days" defaultValue={90} min={1} className={`${smallInput} w-24!`} />
          <span>days.</span>
          <Submit className={dangerBtn}>Delete</Submit>
        </ActionForm>
      </Panel>
    </div>
  );
}

async function Table({ filters }: { filters: ReturnType<typeof parseApptFilters> }) {
  const rows = await prisma.appointment.findMany({ where: apptWhere(filters), orderBy: { startsAt: "asc" }, take: 500 });
  if (rows.length === 0) return <Panel><p className="text-sm text-slate-500">No appointments match these filters.</p></Panel>;
  return (
    <div className="overflow-x-auto rounded-2xl bg-surface shadow-sm ring-1 ring-slate-200/70">
      <table className="w-full text-left text-sm">
        <thead className="bg-slate-50 text-xs uppercase text-slate-500">
          <tr>
            <th className="px-4 py-3">Date</th>
            <th className="px-4 py-3">Time</th>
            <th className="px-4 py-3">Email</th>
            <th className="px-4 py-3">Status</th>
            <th className="px-4 py-3">Meeting link</th>
            <th className="px-4 py-3" />
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.map((a) => (
            <tr key={a.id} className="hover:bg-calm-50/50">
              <td className="whitespace-nowrap px-4 py-3">{formatDate(a.startsAt, "en", false)}</td>
              <td className="whitespace-nowrap px-4 py-3 tabular-nums">{formatTime(a.startsAt, "en")}</td>
              <td className="max-w-56 truncate px-4 py-3">{a.email}</td>
              <td className="px-4 py-3"><StatusBadge status={a.status} /></td>
              <td className="px-4 py-3">{a.meetingLink ? <span className="text-calm-700">Added</span> : <span className="text-slate-400">—</span>}</td>
              <td className="px-4 py-3 text-right">
                <Link href={`/admin/appointments/${a.id}`} className="font-medium text-calm-700 hover:underline">
                  Manage
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {rows.length === 500 && <p className="p-3 text-xs text-slate-500">Showing the first 500. Narrow the filters to see more.</p>}
    </div>
  );
}

async function Calendar({ month, filters }: { month: string; filters: ReturnType<typeof parseApptFilters> }) {
  const current = /^\d{4}-\d{2}$/.test(month) ? month : todayInDhaka().slice(0, 7);
  const first = `${current}-01`;
  const [y, m] = current.split("-").map(Number);
  const nextMonth = `${m === 12 ? y + 1 : y}-${String(m === 12 ? 1 : m + 1).padStart(2, "0")}`;
  const prevMonth = `${m === 1 ? y - 1 : y}-${String(m === 1 ? 12 : m - 1).padStart(2, "0")}`;
  const start = addDays(first, -dhakaParts(dhakaToUtc(first)).weekday); // grid starts on Sunday
  const days = Array.from({ length: 42 }, (_, i) => addDays(start, i));

  const appts = await prisma.appointment.findMany({
    where: { ...apptWhere({ ...filters, from: "", to: "" }), startsAt: { gte: dhakaToUtc(days[0]), lt: dhakaToUtc(addDays(days[41], 1)) } },
    orderBy: { startsAt: "asc" },
  });
  const byDay = new Map<string, typeof appts>();
  for (const a of appts) {
    const d = dhakaParts(a.startsAt).date;
    byDay.set(d, [...(byDay.get(d) ?? []), a]);
  }
  const link = (mo: string) => `/admin/appointments?view=calendar&month=${mo}${filters.q ? `&q=${encodeURIComponent(filters.q)}` : ""}${filters.status ? `&status=${filters.status}` : ""}`;
  const today = todayInDhaka();

  return (
    <Panel>
      <div className="mb-4 flex items-center justify-between">
        <Link href={link(prevMonth)} className={ghostBtn}>← Previous</Link>
        <h2 className="font-semibold text-calm-900">
          {new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(Date.UTC(y, m - 1, 1)))}
        </h2>
        <Link href={link(nextMonth)} className={ghostBtn}>Next →</Link>
      </div>
      <div className="grid grid-cols-7 gap-px overflow-hidden rounded-xl bg-slate-200 text-xs">
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
          <div key={d} className="bg-slate-50 p-2 text-center font-medium text-slate-500">{d}</div>
        ))}
        {days.map((d) => {
          const items = byDay.get(d) ?? [];
          return (
            <div key={d} className={`min-h-24 bg-surface p-1.5 ${d.slice(0, 7) !== current ? "opacity-40" : ""}`}>
              <Link
                href={`/admin/appointments?from=${d}&to=${d}`}
                className={`mb-1 inline-flex h-6 w-6 items-center justify-center rounded-full ${d === today ? "bg-calm-700 text-white" : "text-slate-600 hover:bg-calm-50"}`}
              >
                {Number(d.slice(8))}
              </Link>
              <ul className="space-y-1">
                {items.slice(0, 4).map((a) => (
                  <li key={a.id}>
                    <Link
                      href={`/admin/appointments/${a.id}`}
                      title={`${formatTime(a.startsAt, "en")} ${a.email} (${statusLabel[a.status]})`}
                      className={`block truncate rounded px-1.5 py-0.5 ${
                        a.status === "CONFIRMED" ? "bg-calm-100 text-calm-900" : a.status === "PENDING" ? "bg-amber-100 text-amber-900" : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {formatTime(a.startsAt, "en")} {a.email.split("@")[0]}
                    </Link>
                  </li>
                ))}
                {items.length > 4 && (
                  <li>
                    <Link href={`/admin/appointments?from=${d}&to=${d}`} className="px-1.5 text-calm-700">+{items.length - 4} more</Link>
                  </li>
                )}
              </ul>
            </div>
          );
        })}
      </div>
    </Panel>
  );
}
