"use client";

import Link from "next/link";
import { useState } from "react";
import Icon from "@/components/Icons";
import { fill, type Lang } from "@/lib/i18n";
import { CHECKS, type Bi, type Check, type Tone } from "@/lib/self-checks";
import { wellbeing } from "@/lib/wellbeing-text";

// The whole check runs in the browser. Answers live only in this component's memory:
// nothing is sent to the server, stored in the browser or tracked.

const TONE_STYLE: Record<Tone, { ring: string; chip: string }> = {
  minimal: { ring: "stroke-emerald-500", chip: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300" },
  negative: { ring: "stroke-emerald-500", chip: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300" },
  mild: { ring: "stroke-sky-500", chip: "bg-sky-100 text-sky-800" },
  moderate: { ring: "stroke-amber-500", chip: "bg-amber-100 text-amber-800" },
  positive: { ring: "stroke-amber-500", chip: "bg-amber-100 text-amber-800" },
  modSevere: { ring: "stroke-orange-500", chip: "bg-orange-100 text-orange-800" },
  severe: { ring: "stroke-rose-500", chip: "bg-rose-100 text-rose-800" },
};

// The question and answers show the other language as a small line underneath.
function Both({ text, lang, other, small }: { text: Bi; lang: Lang; other: Lang; small: string }) {
  return (
    <>
      <span className="block">{text[lang]}</span>
      <span lang={other} className={`mt-1 block font-sans font-normal text-slate-500 ${small}`}>{text[other]}</span>
    </>
  );
}

export default function SelfCheck({ lang }: { lang: Lang }) {
  const t = wellbeing[lang].selfCheck;
  const other: Lang = lang === "bn" ? "en" : "bn";
  const num = (n: number) => n.toLocaleString(lang === "bn" ? "bn-BD" : "en");
  const [check, setCheck] = useState<Check | null>(null);
  const [answers, setAnswers] = useState<number[]>([]);

  const begin = (next: Check | null) => {
    setCheck(next);
    setAnswers([]);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // ---------------------------------------------------------------- choose a check
  if (!check) {
    return (
      <div>
        <h2 className="mb-4 text-lg font-semibold text-calm-900">{t.choose}</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {CHECKS.map((c) => (
            <button
              key={c.key}
              type="button"
              onClick={() => begin(c)}
              className="group card relative flex items-start gap-4 overflow-hidden p-5 text-left transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-calm-900/10"
            >
              <div className="pointer-events-none absolute -right-10 -top-10 h-28 w-28 rounded-full bg-calm-100 opacity-0 blur-2xl transition-opacity group-hover:opacity-100" aria-hidden />
              <span className="icon-tile relative shrink-0 transition-transform duration-300 group-hover:scale-110">
                <Icon name={c.icon} />
              </span>
              <span className="relative min-w-0 flex-1">
                <span className="block font-brand text-lg font-bold text-calm-900">{c.name[lang]}</span>
                <span className="mt-0.5 block text-sm text-slate-600">{c.about[lang]}</span>
                <span className="mt-2 block text-xs font-medium text-calm-600">
                  {c.instrument} · {fill(t.count, { n: num(c.questions.length) })}
                </span>
              </span>
              <span aria-hidden className="relative self-center text-calm-600 transition-transform group-hover:translate-x-1">→</span>
            </button>
          ))}
        </div>
      </div>
    );
  }

  const questions = check.questions;

  // ---------------------------------------------------------------- result
  if (answers.length === questions.length) {
    const r = check.evaluate(answers);
    const urgentFirst = r.crisis || r.tone === "severe" || r.tone === "modSevere";
    const calmFirst = r.tone === "minimal" || r.tone === "negative";
    const circumference = 2 * Math.PI * 52;
    return (
      <div className="space-y-5" aria-live="polite">
        {r.crisis && (
          <div className="flex gap-4 rounded-3xl bg-rose-50 p-5 ring-1 ring-rose-200">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-rose-100 text-rose-700">
              <Icon name="alert" />
            </span>
            <div>
              <h3 className="font-semibold text-rose-800">{t.crisisTitle}</h3>
              <p className="mt-1 text-sm text-rose-900">{t.crisisText}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <a href="tel:999" className="btn-urgent px-4 py-2 text-sm">999</a>
                <Link href={`/${lang}/urgent`} className="btn-secondary px-4 py-2 text-sm">{t.actions.urgent}</Link>
              </div>
            </div>
          </div>
        )}

        <div className="card grid items-center gap-6 sm:grid-cols-[auto_1fr]">
          <div className="relative mx-auto h-36 w-36">
            <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90" aria-hidden>
              <circle cx="60" cy="60" r="52" className="fill-none stroke-slate-200" strokeWidth="10" />
              <circle
                cx="60"
                cy="60"
                r="52"
                className={`fill-none ${TONE_STYLE[r.tone].ring}`}
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={circumference * (1 - r.score / r.max)}
                style={{ transition: "stroke-dashoffset 1s ease" }}
              />
            </svg>
            <div className="absolute inset-0 grid place-items-center text-center">
              <div>
                <p className="font-brand text-4xl font-extrabold text-calm-900">{num(r.score)}</p>
                <p className="text-xs text-slate-500">/ {num(r.max)}</p>
              </div>
            </div>
          </div>
          <div>
            <p className="text-sm font-medium text-slate-500">
              {t.resultTitle} · {check.name[lang]}
            </p>
            <p className={`mt-2 inline-block rounded-full px-3 py-1 text-sm font-semibold ${TONE_STYLE[r.tone].chip}`}>
              {r.label ? r.label[lang] : t.levels[r.tone]}
            </p>
            <p className="sr-only">{fill(t.score, { score: num(r.score), max: num(r.max) })}</p>
            <p className="mt-3 text-slate-700">{t.advice[r.tone]}</p>
            <div className="mt-5 flex flex-wrap gap-2">
              {urgentFirst ? (
                <>
                  <Link href={`/${lang}/urgent`} className="btn-urgent px-5 py-2.5 text-sm">{t.actions.urgent}</Link>
                  <Link href={`/${lang}/book`} className="btn-primary px-5 py-2.5 text-sm">{t.actions.book}</Link>
                </>
              ) : calmFirst ? (
                <Link href={`/${lang}/calm`} className="btn-primary px-5 py-2.5 text-sm">{t.actions.calm}</Link>
              ) : (
                <>
                  <Link href={`/${lang}/book`} className="btn-primary px-5 py-2.5 text-sm">{t.actions.book}</Link>
                  <Link href={`/${lang}/calm`} className="btn-secondary px-5 py-2.5 text-sm">{t.actions.calm}</Link>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => begin(null)} className="btn-secondary px-4 py-2 text-sm">
            {t.actions.other}
          </button>
          <button type="button" onClick={() => begin(check)} className="btn-secondary px-4 py-2 text-sm">
            {t.actions.again}
          </button>
        </div>
      </div>
    );
  }

  // ---------------------------------------------------------------- one question at a time
  const index = answers.length;
  const question = questions[index];
  const options = question.options ?? check.options;
  const stem = question.stem === undefined ? check.stem : question.stem;
  const progress = (index / questions.length) * 100;

  return (
    <div className="card overflow-hidden p-0">
      <div className="h-1.5 bg-slate-100">
        <div className="h-full rounded-r-full bg-linear-to-r from-calm-500 to-ocean-500 transition-[width] duration-500" style={{ width: `${progress}%` }} />
      </div>
      <div className="p-6 sm:p-8">
        <div className="flex items-center justify-between gap-3 text-sm text-slate-500">
          <span>{fill(t.questionOf, { n: num(index + 1), total: num(questions.length) })}</span>
          <span className="font-medium text-calm-700">{check.name[lang]}</span>
        </div>
        {stem && <p className="mt-6 text-sm text-slate-500">{stem[lang]}</p>}
        {/* key restarts the entrance animation for each new question */}
        <h2 key={`${check.key}-${index}`} className={`${stem ? "mt-2" : "mt-6"} animate-fade-up text-balance font-brand text-2xl font-bold text-calm-900 sm:text-3xl`}>
          <Both text={question.text} lang={lang} other={other} small="text-base sm:text-lg" />
        </h2>
        <div className={`mt-7 grid gap-3 ${options.length === 2 ? "grid-cols-2" : "sm:grid-cols-2"}`}>
          {options.map((label, value) => (
            <button
              key={label.en}
              type="button"
              onClick={() => setAnswers([...answers, value])}
              className="group flex items-center gap-3 rounded-2xl bg-surface px-4 py-3 text-left font-medium text-slate-800 ring-1 ring-slate-200 transition hover:-translate-y-0.5 hover:bg-calm-50 hover:ring-calm-400"
            >
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-calm-50 text-sm font-bold text-calm-700 ring-1 ring-calm-200 transition group-hover:bg-calm-600 group-hover:text-white">
                {num(value)}
              </span>
              <span className="min-w-0">
                <Both text={label} lang={lang} other={other} small="text-[13px] leading-snug" />
              </span>
            </button>
          ))}
        </div>
        <div className="mt-6 flex flex-wrap justify-between gap-2 text-sm">
          <button
            type="button"
            onClick={() => (index === 0 ? begin(null) : setAnswers(answers.slice(0, -1)))}
            className="rounded-lg px-2 py-1 text-slate-500 hover:text-calm-700"
          >
            ← {index === 0 ? t.quit : t.back}
          </button>
        </div>
      </div>
    </div>
  );
}
