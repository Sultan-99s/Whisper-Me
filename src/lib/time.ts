// All scheduling uses Bangladesh time (UTC+6, no daylight saving).
// Dates are stored in UTC and converted only for input and display.

import type { Lang } from "./i18n";

export const TIME_ZONE = "Asia/Dhaka";
const OFFSET_MS = 6 * 60 * 60 * 1000;
export const DAY_MS = 24 * 60 * 60 * 1000;

/** "2026-12-10" + "17:00" in Dhaka -> UTC Date */
export function dhakaToUtc(date: string, time = "00:00"): Date {
  const [y, m, d] = date.split("-").map(Number);
  const [h, min] = time.split(":").map(Number);
  return new Date(Date.UTC(y, m - 1, d, h, min) - OFFSET_MS);
}

/** UTC Date -> Dhaka calendar parts */
export function dhakaParts(dt: Date) {
  const shifted = new Date(dt.getTime() + OFFSET_MS);
  const iso = shifted.toISOString();
  return { date: iso.slice(0, 10), time: iso.slice(11, 16), weekday: shifted.getUTCDay() };
}

export function todayInDhaka(): string {
  return dhakaParts(new Date()).date;
}

export function addDays(date: string, days: number): string {
  return dhakaParts(new Date(dhakaToUtc(date).getTime() + days * DAY_MS)).date;
}

export function isValidDate(value: unknown): value is string {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && !isNaN(dhakaToUtc(value).getTime());
}

export function isValidTime(value: unknown): value is string {
  return typeof value === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

const localeOf = (lang: Lang) => (lang === "bn" ? "bn-BD" : "en-GB");

export function formatDate(dt: Date, lang: Lang, long = true): string {
  return new Intl.DateTimeFormat(localeOf(lang), {
    timeZone: TIME_ZONE,
    weekday: long ? "long" : "short",
    day: "numeric",
    month: long ? "long" : "short",
    year: long ? "numeric" : undefined,
  }).format(dt);
}

export function formatTime(dt: Date, lang: Lang): string {
  return new Intl.DateTimeFormat(localeOf(lang), {
    timeZone: TIME_ZONE,
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(dt);
}

export function formatDateTime(dt: Date, lang: Lang): string {
  return `${formatDate(dt, lang)}, ${formatTime(dt, lang)}`;
}

export function isFuture(dt: Date): boolean {
  return dt.getTime() > Date.now();
}

// ---------------------------------------------------------------- months (calendar views)

/** "2026-12-10" -> "2026-12" */
export function monthOf(date: string): string {
  return date.slice(0, 7);
}

export function isValidMonth(value: unknown): value is string {
  return typeof value === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(value);
}

/** "2026-12" + 1 -> "2027-01" */
export function addMonths(month: string, n: number): string {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + n, 1));
  return d.toISOString().slice(0, 7);
}

/** Every date of the month, "2026-12-01" … "2026-12-31" */
export function datesOfMonth(month: string): string[] {
  const [y, m] = month.split("-").map(Number);
  const count = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return Array.from({ length: count }, (_, i) => `${month}-${String(i + 1).padStart(2, "0")}`);
}

export function formatMonth(month: string, lang: Lang): string {
  return new Intl.DateTimeFormat(localeOf(lang), { timeZone: TIME_ZONE, month: "long", year: "numeric" }).format(
    dhakaToUtc(`${month}-01`, "12:00"),
  );
}

/** Short weekday names, Sunday first */
export function weekdayNames(lang: Lang): string[] {
  const fmt = new Intl.DateTimeFormat(localeOf(lang), { timeZone: TIME_ZONE, weekday: "short" });
  // 2026-01-04 is a Sunday.
  return Array.from({ length: 7 }, (_, i) => fmt.format(dhakaToUtc(addDays("2026-01-04", i), "12:00")));
}

export function formatNumber(n: number, lang: Lang): string {
  return n.toLocaleString(lang === "bn" ? "bn-BD" : "en");
}
