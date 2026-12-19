"use client";

import { useEffect, useState, useTransition } from "react";
import { fill, type ErrorCode, type Lang, type UiText } from "@/lib/i18n";

type Result = { ok: true; resendAt?: string } | { ok: false; error: ErrorCode; n?: number };

/** Six-digit code box with a countdown for the hold and a "send a new code" button. */
export default function CodeEntry(props: {
  lang: Lang;
  t: UiText;
  email: string;
  expiresAt: string;
  resendAt: string;
  submitLabel: string;
  notice?: string;
  onVerify: (code: string) => Promise<Result>;
  onResend: () => Promise<Result>;
  onFatal: (error: ErrorCode) => void; // the hold is gone: go back to the start
}) {
  const { t, lang } = props;
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [resendAt, setResendAt] = useState(props.resendAt);
  const [pending, start] = useTransition();
  const num = (n: number) => n.toLocaleString(lang === "bn" ? "bn-BD" : "en");

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const left = Math.max(0, Math.floor((new Date(props.expiresAt).getTime() - now) / 1000));
  const resendIn = Math.max(0, Math.ceil((new Date(resendAt).getTime() - now) / 1000));
  const onFatal = props.onFatal;

  useEffect(() => {
    if (left === 0) onFatal("expired");
  }, [left, onFatal]);

  const handle = (r: Result) => {
    if (r.ok) return true;
    if (["expired", "too_many", "not_found", "resend_limit"].includes(r.error)) {
      onFatal(r.error);
      return false;
    }
    setError(fill(t.errors[r.error], { n: num(r.n ?? 0) }));
    return false;
  };

  return (
    <form
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        setError(null);
        start(async () => {
          handle(await props.onVerify(code));
        });
      }}
    >
      <div className="rounded-xl bg-calm-50 p-4 text-sm text-calm-900">
        <p>
          {t.codeSentTo} <strong className="break-all">{props.email}</strong>
        </p>
        {props.notice && <p className="mt-1">{props.notice}</p>}
        <p className="mt-2 font-semibold tabular-nums" aria-live="polite">
          {t.timeLeft}: {num(Math.floor(left / 60))}:{num(left % 60).padStart(2, num(0))}
        </p>
      </div>

      <label className="block">
        <span className="mb-1.5 block font-medium">{t.codeLabel}</span>
        <input
          className="input text-center text-2xl tracking-[0.5em]"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="\d{6}"
          maxLength={6}
          required
          autoFocus
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
        />
      </label>

      {error && (
        <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-800">
          {error}
        </p>
      )}

      <button type="submit" className="btn-primary w-full" disabled={pending || code.length !== 6}>
        {pending ? t.sending : props.submitLabel}
      </button>

      <button
        type="button"
        className="w-full text-sm text-calm-700 underline-offset-2 hover:underline disabled:text-slate-400 disabled:no-underline"
        disabled={pending || resendIn > 0}
        onClick={() => {
          setError(null);
          start(async () => {
            const r = await props.onResend();
            if (handle(r) && r.ok && r.resendAt) setResendAt(r.resendAt);
          });
        }}
      >
        {resendIn > 0 ? fill(t.resendIn, { s: num(resendIn) }) : t.resend}
      </button>
    </form>
  );
}
