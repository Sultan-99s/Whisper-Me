"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { submitFeedbackAction } from "@/app/[lang]/actions";
import Icon from "@/components/Icons";
import { fill, type Lang } from "@/lib/i18n";
import { wellbeing } from "@/lib/wellbeing-text";

const MAX = 400;

export default function FeedbackForm({ lang, appointmentId, token }: { lang: Lang; appointmentId: string; token: string }) {
  const t = wellbeing[lang].feedback;
  const num = (n: number) => n.toLocaleString(lang === "bn" ? "bn-BD" : "en");
  const [body, setBody] = useState("");
  const [error, setError] = useState<keyof typeof t.errors | null>(null);
  const [sent, setSent] = useState(false);
  const [pending, start] = useTransition();

  if (sent) {
    return (
      <div className="card text-center">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400">
          <Icon name="check" className="h-7 w-7" strokeWidth={2.5} />
        </span>
        <h1 className="mt-4 font-brand text-2xl font-bold text-calm-900">{t.thanksTitle}</h1>
        <p className="mt-2 text-slate-600">{t.thanksText}</p>
        <Link href={`/${lang}`} className="btn-primary mt-6 px-6">{t.home}</Link>
      </div>
    );
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    start(async () => {
      try {
        const res = await submitFeedbackAction({ appointmentId, token, body, lang });
        if (res.ok) setSent(true);
        else setError(res.error);
      } catch {
        setError("generic");
      }
    });
  };

  return (
    <form onSubmit={submit} className="card">
      <span className="icon-tile">
        <Icon name="heart" />
      </span>
      <h1 className="mt-4 font-brand text-2xl font-bold text-calm-900">{t.title}</h1>
      <p className="mt-2 text-slate-600">{t.intro}</p>
      <textarea
        value={body}
        onChange={(e) => setBody(e.target.value.slice(0, MAX))}
        placeholder={t.placeholder}
        rows={5}
        className="input mt-5 resize-none"
        aria-label={t.placeholder}
        required
      />
      <div className="mt-1.5 flex justify-between gap-3 text-xs text-slate-500">
        <span>{t.rules}</span>
        <span className="shrink-0">{fill(t.count, { n: num(body.length), max: num(MAX) })}</span>
      </div>
      {error && <p className="mt-3 rounded-xl bg-rose-50 px-4 py-2 text-sm text-rose-800 ring-1 ring-rose-200" role="alert">{t.errors[error]}</p>}
      <button type="submit" disabled={pending || body.trim().length < 10} className="btn-primary mt-5 w-full disabled:opacity-50">
        <Icon name="send" />
        {pending ? t.sending : t.submit}
      </button>
    </form>
  );
}
