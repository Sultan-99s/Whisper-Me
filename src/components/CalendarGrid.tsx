import type { ReactNode } from "react";
import type { Lang } from "@/lib/i18n";
import { datesOfMonth, dhakaParts, dhakaToUtc, formatMonth, formatNumber, weekdayNames } from "@/lib/time";

// A month calendar shared by the booking page and the admin Slots page.
// It has no state of its own, so it works in both server and client components:
// the parent decides what each day shows and how it is picked (button or link).

export type DayState = "available" | "selected" | "unavailable" | "past";

/** Classes for one day cell. Past days and days without free times are blurred. */
export function dayCellClass(state: DayState, isToday: boolean): string {
  const base =
    "relative flex aspect-square w-full flex-col items-center justify-center rounded-xl text-sm transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-calm-600 sm:aspect-[5/4]";
  const today = isToday ? " ring-2 ring-calm-500 ring-offset-1 ring-offset-surface" : "";
  switch (state) {
    case "selected":
      return `${base}${today} bg-calm-700 font-semibold text-white shadow-sm`;
    case "available":
      return `${base}${today} bg-surface font-medium text-slate-900 ring-1 ring-calm-200 hover:bg-calm-50 hover:ring-calm-500`;
    case "unavailable":
      return `${base}${today} text-slate-400 opacity-60 blur-[0.6px]`;
    case "past":
      return `${base}${today} text-slate-300 opacity-50 blur-[1px]`;
  }
}

export default function CalendarGrid(props: {
  month: string; // "2026-12"
  lang: Lang;
  prev: ReactNode; // a button or link, already disabled when there is no earlier month
  next: ReactNode;
  renderDay: (date: string, dayNumber: string) => ReactNode;
}) {
  const { month, lang } = props;
  const dates = datesOfMonth(month);
  const lead = dhakaParts(dhakaToUtc(dates[0], "12:00")).weekday; // empty cells before the 1st

  return (
    <div>
      <div className="mb-3 flex items-center justify-between gap-2">
        {props.prev}
        <h3 className="text-base font-semibold text-calm-900" aria-live="polite">
          {formatMonth(month, lang)}
        </h3>
        {props.next}
      </div>
      <div className="grid grid-cols-7 gap-1 sm:gap-1.5" role="grid">
        {weekdayNames(lang).map((w) => (
          <div key={w} className="pb-1 text-center text-xs font-medium text-slate-500" role="columnheader">
            {w}
          </div>
        ))}
        {Array.from({ length: lead }, (_, i) => (
          <div key={`lead-${i}`} aria-hidden />
        ))}
        {dates.map((d) => (
          <div key={d} role="gridcell">
            {props.renderDay(d, formatNumber(Number(d.slice(8)), lang))}
          </div>
        ))}
      </div>
    </div>
  );
}

/** Classes for the ‹ › month buttons. */
export const monthNavClass =
  "flex h-9 w-9 items-center justify-center rounded-full text-lg text-calm-800 ring-1 ring-slate-200 hover:bg-calm-50 aria-disabled:pointer-events-none aria-disabled:opacity-30 disabled:pointer-events-none disabled:opacity-30";
