"use client";

import Link from "next/link";
import { useCallback, useMemo, useState, useTransition } from "react";
import { fetchSlotsAction, holdSlotAction, resendCodeAction, verifyCodeAction } from "@/app/[lang]/actions";
import CodeEntry from "@/components/CodeEntry";
import CalendarGrid, { dayCellClass, monthNavClass } from "@/components/CalendarGrid";
import { fill, ui, type ErrorCode, type Lang } from "@/lib/i18n";
import { addMonths, dhakaParts, dhakaToUtc, formatDate, formatNumber, formatTime, monthOf, todayInDhaka } from "@/lib/time";

type Slot = { id: string; startsAt: string; durationMin: number };
type Step = "time" | "email" | "code" | "done";

export default function BookingFlow(props: {
  lang: Lang;
  initialSlots: Slot[];
  instructions: string;
  privacyNotice: string;
  cancellationNote: string;
}) {
  const { lang } = props;
  const t = ui[lang];
  const [slots, setSlots] = useState(props.initialSlots);
  const [step, setStep] = useState<Step>("time");
  const [slot, setSlot] = useState<Slot | null>(null);
  const [day, setDay] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [agree, setAgree] = useState(false);
  const [hold, setHold] = useState<{ id: string; expiresAt: string; resendAt: string } | null>(null);
  const [hasLink, setHasLink] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const byDay = useMemo(() => {
    const map = new Map<string, Slot[]>();
    for (const s of slots) {
      const d = dhakaParts(new Date(s.startsAt)).date;
      map.set(d, [...(map.get(d) ?? []), s]);
    }
    return map;
  }, [slots]);
  const days = [...byDay.keys()];
  const activeDay = day && byDay.has(day) ? day : days[0];
  const today = todayInDhaka();
  const firstMonth = monthOf(today);
  const lastMonth = days.length ? monthOf(days[days.length - 1]) : firstMonth;
  const [month, setMonth] = useState(() => (days[0] ? monthOf(days[0]) : firstMonth));

  // The hold is gone (expired, taken, too many tries): reload free times and start over.
  const restart = useCallback(
    (code: ErrorCode) => {
      setError(t.errors[code]);
      setHold(null);
      setSlot(null);
      setStep("time");
      fetchSlotsAction().then(setSlots);
    },
    [t],
  );

  const steps: [Step, string][] = [
    ["time", t.stepTime],
    ["email", t.stepEmail],
    ["code", t.stepCode],
  ];
  const stepIndex = step === "done" ? 3 : steps.findIndex(([s]) => s === step);

  return (
    <div className="card">
      {step !== "done" && (
        <ol className="mb-6 flex items-center gap-2 text-sm" aria-label="Progress">
          {steps.map(([key, label], i) => (
            <li key={key} className="flex flex-1 items-center gap-2">
              <span
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                  i <= stepIndex ? "bg-calm-700 text-white" : "bg-slate-100 text-slate-500"
                }`}
                aria-current={i === stepIndex ? "step" : undefined}
              >
                {(i + 1).toLocaleString(lang === "bn" ? "bn-BD" : "en")}
              </span>
              <span className={i === stepIndex ? "font-medium text-calm-900" : "text-slate-500"}>{label}</span>
              {i < steps.length - 1 && <span className="h-px flex-1 bg-slate-200" />}
            </li>
          ))}
        </ol>
      )}

      {error && step !== "done" && (
        <p role="alert" className="mb-5 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-800">
          {error}
        </p>
      )}

      {step === "time" && (
        <div>
          <p className="mb-5 text-slate-600">{props.instructions}</p>
          {days.length === 0 ? (
            <p className="rounded-xl bg-sand-100 p-5 text-slate-700">
              {t.noSlots}{" "}
              <Link href={`/${lang}/urgent`} className="font-medium text-calm-700 underline">
                {t.urgentCta}
              </Link>
            </p>
          ) : (
            <>
              <h2 className="mb-1 font-semibold text-calm-900">{t.chooseDate}</h2>
              <p className="mb-4 text-sm text-slate-500">{t.calendarHint}</p>
              <CalendarGrid
                month={month}
                lang={lang}
                prev={
                  <button type="button" className={monthNavClass} aria-label={t.prevMonth} disabled={month <= firstMonth} onClick={() => setMonth(addMonths(month, -1))}>
                    ‹
                  </button>
                }
                next={
                  <button type="button" className={monthNavClass} aria-label={t.nextMonth} disabled={month >= lastMonth} onClick={() => setMonth(addMonths(month, 1))}>
                    ›
                  </button>
                }
                renderDay={(d, num) => {
                  const free = byDay.get(d)?.length ?? 0;
                  const state = d < today ? "past" : d === activeDay ? "selected" : free ? "available" : "unavailable";
                  const label = formatDate(dhakaToUtc(d, "12:00"), lang);
                  return (
                    <button
                      type="button"
                      disabled={state === "past" || state === "unavailable"}
                      aria-pressed={state === "selected"}
                      aria-label={free ? `${label}, ${fill(t.freeCount, { n: formatNumber(free, lang) })}` : label}
                      onClick={() => {
                        setDay(d);
                        setMonth(monthOf(d));
                      }}
                      className={`${dayCellClass(state, d === today)} disabled:cursor-not-allowed`}
                    >
                      <span>{num}</span>
                      {free > 0 && state !== "past" && (
                        <span className={`mt-0.5 hidden text-[10px] leading-none sm:block ${state === "selected" ? "text-calm-100" : "text-calm-700"}`}>
                          {fill(t.freeCount, { n: formatNumber(free, lang) })}
                        </span>
                      )}
                      {free > 0 && state !== "past" && (
                        <span className={`mt-1 h-1 w-1 rounded-full sm:hidden ${state === "selected" ? "bg-white" : "bg-calm-600"}`} aria-hidden />
                      )}
                    </button>
                  );
                }}
              />
              <h2 className="mb-3 mt-6 font-semibold text-calm-900">
                {fill(t.timesOn, { date: formatDate(dhakaToUtc(activeDay, "12:00"), lang) })}
              </h2>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {byDay.get(activeDay)!.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      setSlot(s);
                      setError(null);
                      setStep("email");
                    }}
                    className="rounded-xl bg-surface px-3 py-3 text-center ring-1 ring-slate-200 transition-colors hover:bg-calm-50 hover:ring-calm-500"
                  >
                    <span className="block font-medium text-slate-900">{formatTime(new Date(s.startsAt), lang)}</span>
                    <span className="text-xs text-slate-500">
                      {s.durationMin.toLocaleString(lang === "bn" ? "bn-BD" : "en")} {t.minutes}
                    </span>
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {slot && step !== "time" && step !== "done" && (
        <div className="mb-5 flex items-center justify-between gap-3 rounded-xl bg-sand-100 px-4 py-3">
          <div>
            <p className="text-xs text-slate-500">{t.selected}</p>
            <p className="font-medium text-slate-900">
              {formatDate(new Date(slot.startsAt), lang)}, {formatTime(new Date(slot.startsAt), lang)}
            </p>
          </div>
          {step === "email" && (
            <button type="button" className="text-sm font-medium text-calm-700 hover:underline" onClick={() => setStep("time")}>
              {t.change}
            </button>
          )}
        </div>
      )}

      {step === "email" && slot && (
        <form
          className="space-y-5"
          onSubmit={(e) => {
            e.preventDefault();
            setError(null);
            const website = new FormData(e.currentTarget).get("website");
            start(async () => {
              const r = await holdSlotAction({ slotId: slot.id, email, lang, website });
              if (r.ok) {
                setHold({ id: r.appointmentId, expiresAt: r.holdExpiresAt, resendAt: r.resendAt });
                setStep("code");
              } else if (r.error === "slot_taken" || r.error === "slot_unavailable") {
                restart(r.error);
              } else {
                setError(t.errors[r.error]);
              }
            });
          }}
        >
          <label className="block">
            <span className="mb-1.5 block font-medium">{t.emailLabel}</span>
            <input
              type="email"
              className="input"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <span className="mt-1.5 block text-sm text-slate-500">{t.emailHelp}</span>
          </label>
          {/* Hidden from people; bots that fill in every field are ignored. */}
          <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
          <p className="rounded-xl bg-sand-100 p-4 text-sm text-slate-600">{props.privacyNotice}</p>
          <label className="flex items-start gap-3 text-sm">
            <input type="checkbox" className="mt-1 h-4 w-4 accent-calm-700" checked={agree} onChange={(e) => setAgree(e.target.checked)} required />
            <span>{t.agree}</span>
          </label>
          <button type="submit" className="btn-primary w-full" disabled={pending || !agree}>
            {pending ? t.sending : t.continue}
          </button>
        </form>
      )}

      {step === "code" && hold && (
        <CodeEntry
          lang={lang}
          t={t}
          email={email}
          expiresAt={hold.expiresAt}
          resendAt={hold.resendAt}
          submitLabel={t.verify}
          notice={t.holdNotice}
          onVerify={async (code) => {
            const r = await verifyCodeAction({ id: hold.id, code });
            if (r.ok) {
              setHasLink(r.hasLink);
              setStep("done");
              return { ok: true };
            }
            return r;
          }}
          onResend={() => resendCodeAction({ id: hold.id })}
          onFatal={restart}
        />
      )}

      {step === "done" && slot && (
        <div className="text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-calm-100 text-2xl text-calm-700" aria-hidden>
            ✓
          </div>
          <h2 className="mt-4 text-2xl font-semibold text-calm-900">{t.successTitle}</h2>
          <p className="mt-3 text-lg font-medium text-slate-900">
            {formatDate(new Date(slot.startsAt), lang)}, {formatTime(new Date(slot.startsAt), lang)}
          </p>
          <p className="mt-3 text-slate-600">{t.successText}</p>
          {!hasLink && <p className="mt-2 text-slate-600">{t.linkLater}</p>}
          <p className="mt-5 rounded-xl bg-sand-100 p-4 text-sm text-slate-600">{props.cancellationNote}</p>
          <Link href={`/${lang}`} className="btn-secondary mt-6">
            {t.backHome}
          </Link>
        </div>
      )}
    </div>
  );
}
