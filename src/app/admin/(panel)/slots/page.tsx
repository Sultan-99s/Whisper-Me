import { connection } from "next/server";
import Link from "next/link";
import { addSlotAction, bulkSlotsAction, deleteSlotAction, editSlotAction, openSlotsAction, toggleSlotAction } from "@/app/admin/actions";
import ActionForm, { Submit } from "@/components/admin/ActionForm";
import CalendarGrid, { dayCellClass, monthNavClass, type DayState } from "@/components/CalendarGrid";
import { dangerBtn, Field, ghostBtn, PageTitle, Panel, smallBtn, smallInput } from "@/components/admin/ui";
import { first } from "@/lib/admin-data";
import { prisma } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { addDays, addMonths, datesOfMonth, dhakaParts, dhakaToUtc, formatDate, formatTime, isValidDate, isValidMonth, monthOf, todayInDhaka } from "@/lib/time";

export const instant = false;

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default async function SlotsPage({ searchParams }: PageProps<"/admin/slots">) {
  await connection(); // always render at request time
  const sp = await searchParams;
  const today = todayInDhaka();
  // ?date= is the picked day; ?month= is the month on screen (defaults to the picked day's).
  const picked = isValidDate(first(sp.date)) ? first(sp.date)! : today;
  const month = isValidMonth(first(sp.month)) ? first(sp.month)! : monthOf(picked);
  const monthDates = datesOfMonth(month);
  const from = monthDates[0];
  const to = monthDates[monthDates.length - 1];
  const href = (q: { date?: string; month?: string }) =>
    `/admin/slots?${new URLSearchParams({ date: q.date ?? picked, month: q.month ?? (q.date ? monthOf(q.date) : month) })}`;
  const settings = await getSettings();
  const now = new Date();

  const slots = await prisma.slot.findMany({
    where: {
      OR: [
        { startsAt: { gte: dhakaToUtc(from), lt: dhakaToUtc(addDays(to, 1)) } },
        { startsAt: { gte: dhakaToUtc(picked), lt: dhakaToUtc(addDays(picked, 1)) } },
      ],
    },
    orderBy: { startsAt: "asc" },
    include: {
      appointments: {
        where: { OR: [{ status: "CONFIRMED" }, { status: "PENDING", holdExpiresAt: { gt: now } }] },
        select: { id: true, status: true, email: true },
      },
    },
  });
  const byDay = new Map<string, typeof slots>();
  for (const s of slots) {
    const d = dhakaParts(s.startsAt).date;
    byDay.set(d, [...(byDay.get(d) ?? []), s]);
  }
  const pickedSlots = byDay.get(picked) ?? [];

  return (
    <div>
      <PageTitle>Time slots</PageTitle>

      <div className="mb-6 grid gap-4 lg:grid-cols-5">
        <Panel className="lg:col-span-3">
          <CalendarGrid
            month={month}
            lang="en"
            prev={<Link href={href({ month: addMonths(month, -1) })} className={monthNavClass} aria-label="Previous month">‹</Link>}
            next={<Link href={href({ month: addMonths(month, 1) })} className={monthNavClass} aria-label="Next month">›</Link>}
            renderDay={(d, num) => {
              const items = byDay.get(d) ?? [];
              const open = items.filter((s) => s.enabled && !s.appointments.length && s.startsAt > now).length;
              const booked = items.filter((s) => s.appointments.length).length;
              const state: DayState = d === picked ? "selected" : d < today ? "past" : open || booked ? "available" : "unavailable";
              return (
                <Link
                  href={href({ date: d })}
                  scroll={false}
                  aria-current={d === picked ? "date" : undefined}
                  aria-label={`${formatDate(dhakaToUtc(d, "12:00"), "en")}: ${open} open, ${booked} booked`}
                  className={dayCellClass(state, d === today)}
                >
                  <span>{num}</span>
                  {(open > 0 || booked > 0) && (
                    <span className="mt-1 flex gap-1" aria-hidden>
                      {open > 0 && (
                        <span className={`rounded-full px-1.5 text-[10px] leading-4 ${state === "selected" ? "bg-white/20 text-white" : "bg-calm-100 text-calm-800"}`}>{open}</span>
                      )}
                      {booked > 0 && (
                        <span className={`rounded-full px-1.5 text-[10px] leading-4 ${state === "selected" ? "bg-surface text-calm-800" : "bg-calm-700 text-white"}`}>{booked}</span>
                      )}
                    </span>
                  )}
                </Link>
              );
            }}
          />
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
            <span className="flex items-center gap-1.5"><span className="rounded-full bg-calm-100 px-1.5 leading-4 text-calm-800">2</span> open slots</span>
            <span className="flex items-center gap-1.5"><span className="rounded-full bg-calm-700 px-1.5 leading-4 text-white">1</span> booked or held</span>
            <span>Faded days are past or have nothing open.</span>
            {(month !== monthOf(today) || picked !== today) && (
              <Link href={href({ date: today })} className="ml-auto font-medium text-calm-700 hover:underline">Back to today</Link>
            )}
          </div>
        </Panel>

        <Panel className="lg:col-span-2">
          <h3 className={`mb-3 text-sm font-semibold ${picked === today ? "text-calm-700" : "text-slate-700"}`}>
            {formatDate(dhakaToUtc(picked, "12:00"), "en")} {picked === today && "· Today"}
          </h3>
          {pickedSlots.length === 0 ? (
            <p className="mb-4 text-sm text-slate-400">No slots on this day.</p>
          ) : (
            <ul className="mb-4 grid gap-2">
              {pickedSlots.map((s) => {
                const appt = s.appointments[0];
                const past = s.startsAt <= now;
                const state = appt ? (appt.status === "CONFIRMED" ? "Booked" : "Held") : s.enabled ? "Open" : "Closed";
                const tone = appt ? "bg-calm-50 ring-calm-200" : s.enabled ? "bg-surface ring-slate-200" : "bg-slate-50 ring-slate-200 opacity-70";
                return (
                  <li key={s.id} className={`rounded-xl p-3 ring-1 ${tone}`}>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium tabular-nums">
                        {formatTime(s.startsAt, "en")} <span className="text-xs font-normal text-slate-500">· {s.durationMin} min</span>
                      </span>
                      <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${state === "Open" ? "bg-calm-100 text-calm-800" : state === "Closed" ? "bg-slate-200 text-slate-600" : state === "Held" ? "bg-amber-100 text-amber-800" : "bg-calm-700 text-white"}`}>
                        {state}
                      </span>
                    </div>
                    {appt ? (
                      <Link href={`/admin/appointments/${appt.id}`} className="mt-1 block truncate text-sm text-calm-700 hover:underline">{appt.email}</Link>
                    ) : (
                      !past && (
                        <div className="mt-2 flex flex-wrap items-start gap-2">
                          <ActionForm action={toggleSlotAction}>
                            <input type="hidden" name="id" value={s.id} />
                            <Submit className="rounded-md px-2 py-1 text-xs ring-1 ring-slate-300 hover:bg-slate-50">{s.enabled ? "Close" : "Open"}</Submit>
                          </ActionForm>
                          <details className="group">
                            <summary className="cursor-pointer list-none rounded-md px-2 py-1 text-xs ring-1 ring-slate-300 hover:bg-slate-50">Edit</summary>
                            <ActionForm action={editSlotAction} className="mt-2 space-y-2">
                              <input type="hidden" name="id" value={s.id} />
                              <input type="date" name="date" defaultValue={picked} className={smallInput} required />
                              <input type="time" name="time" defaultValue={dhakaParts(s.startsAt).time} className={smallInput} required />
                              <input type="number" name="duration" defaultValue={s.durationMin} min={10} max={240} className={smallInput} required />
                              <Submit className="btn-primary rounded-md px-2 py-1 text-xs">Save</Submit>
                            </ActionForm>
                          </details>
                          <ActionForm action={deleteSlotAction} confirm="Delete this slot?">
                            <input type="hidden" name="id" value={s.id} />
                            <Submit className={`${dangerBtn} px-2! py-1! text-xs!`}>Delete</Submit>
                          </ActionForm>
                        </div>
                      )
                    )}
                  </li>
                );
              })}
            </ul>
          )}
          {picked >= today && (
            <details className="rounded-xl bg-sand-100 p-3" open={pickedSlots.length === 0}>
              <summary className="cursor-pointer text-sm font-medium text-calm-800">Add a slot on this day</summary>
              <ActionForm action={addSlotAction} className="mt-3 flex flex-wrap items-end gap-2">
                <input type="hidden" name="date" value={picked} />
                <Field label="Time"><input type="time" name="time" className={smallInput} required /></Field>
                <Field label="Length (min)"><input type="number" name="duration" defaultValue={settings.defaultSessionMinutes} min={10} max={240} className={smallInput} required /></Field>
                <Submit className={smallBtn}>Add</Submit>
              </ActionForm>
            </details>
          )}
        </Panel>
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Panel title="Open slots" className="xl:col-span-2">
          <ActionForm action={openSlotsAction} className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Field label="From date"><input type="date" name="from" defaultValue={today} min={today} className={smallInput} required /></Field>
              <Field label="To date"><input type="date" name="to" defaultValue={addDays(today, 6)} min={today} className={smallInput} required /></Field>
              <Field label="From time"><input type="time" name="start" defaultValue="17:00" className={smallInput} required /></Field>
              <Field label="To time"><input type="time" name="end" defaultValue="20:00" className={smallInput} required /></Field>
              <Field label="Session length (min)"><input type="number" name="duration" defaultValue={settings.defaultSessionMinutes} min={10} max={240} className={smallInput} required /></Field>
              <Field label="Break between (min)"><input type="number" name="gap" defaultValue={15} min={0} max={120} className={smallInput} /></Field>
            </div>
            <fieldset>
              <legend className="mb-1 text-sm font-medium text-slate-700">On these days</legend>
              <div className="flex flex-wrap gap-2">
                {WEEKDAYS.map((d, i) => (
                  <label key={d} className="flex items-center gap-1.5 rounded-lg bg-sand-100 px-3 py-1.5 text-sm has-[:checked]:bg-calm-100 has-[:checked]:text-calm-900">
                    <input type="checkbox" name="weekday" value={i} defaultChecked className="accent-calm-700" /> {d}
                  </label>
                ))}
              </div>
            </fieldset>
            <p className="text-xs text-slate-500">Times are Bangladesh time. Slots that already exist are skipped.</p>
            <Submit className={smallBtn}>Open slots</Submit>
          </ActionForm>
        </Panel>

        <Panel title="Add one slot">
          <ActionForm action={addSlotAction} className="space-y-3">
            <Field label="Date"><input type="date" name="date" min={today} defaultValue={today} className={smallInput} required /></Field>
            <Field label="Time"><input type="time" name="time" className={smallInput} required /></Field>
            <Field label="Length (min)"><input type="number" name="duration" defaultValue={settings.defaultSessionMinutes} min={10} max={240} className={smallInput} required /></Field>
            <Submit className={smallBtn}>Add slot</Submit>
          </ActionForm>
        </Panel>

        <Panel title="Block or change a period" className="xl:col-span-3">
          <ActionForm action={bulkSlotsAction} className="flex flex-wrap items-end gap-3">
            <Field label="From date"><input type="date" name="from" defaultValue={today} className={smallInput} required /></Field>
            <Field label="To date"><input type="date" name="to" defaultValue={today} className={smallInput} required /></Field>
            <Field label="From time (optional)"><input type="time" name="start" className={smallInput} /></Field>
            <Field label="To time (optional)"><input type="time" name="end" className={smallInput} /></Field>
            <Field label="Action">
              <select name="mode" className={smallInput}>
                <option value="close">Close free slots (block)</option>
                <option value="open">Reopen closed slots</option>
                <option value="delete">Delete free slots</option>
              </select>
            </Field>
            <Submit className={ghostBtn}>Apply</Submit>
            <p className="w-full text-xs text-slate-500">Booked slots are never changed here. Leave the times empty for whole days.</p>
          </ActionForm>
        </Panel>
      </div>

    </div>
  );
}
