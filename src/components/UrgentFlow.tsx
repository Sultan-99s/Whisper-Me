"use client";

import Link from "next/link";
import { useCallback, useState, useTransition } from "react";
import { resendUrgentAction, urgentAction, verifyUrgentAction } from "@/app/[lang]/actions";
import CodeEntry from "@/components/CodeEntry";
import { ui, type ErrorCode, type Lang } from "@/lib/i18n";

export default function UrgentFlow({ lang, privacyNotice }: { lang: Lang; privacyNotice: string }) {
  const t = ui[lang];
  const [step, setStep] = useState<"form" | "code" | "done">("form");
  const [email, setEmail] = useState("");
  const [reason, setReason] = useState("");
  const [agree, setAgree] = useState(false);
  const [req, setReq] = useState<{ id: string; expiresAt: string; resendAt: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const restart = useCallback(
    (code: ErrorCode) => {
      setError(t.errors[code]);
      setReq(null);
      setStep("form");
    },
    [t],
  );

  if (step === "done") {
    return (
      <div className="card text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-calm-100 text-2xl text-calm-700" aria-hidden>
          ✓
        </div>
        <h2 className="mt-4 text-2xl font-semibold text-calm-900">{t.urgentSuccessTitle}</h2>
        <p className="mt-3 text-slate-600">{t.urgentSuccessText}</p>
        <Link href={`/${lang}`} className="btn-secondary mt-6">
          {t.backHome}
        </Link>
      </div>
    );
  }

  return (
    <div className="card">
      {error && (
        <p role="alert" className="mb-5 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-800">
          {error}
        </p>
      )}
      {step === "form" && (
        <form
          className="space-y-5"
          onSubmit={(e) => {
            e.preventDefault();
            setError(null);
            const website = new FormData(e.currentTarget).get("website");
            start(async () => {
              const r = await urgentAction({ email, reason, lang, website });
              if (r.ok) {
                setReq({ id: r.requestId, expiresAt: r.codeExpiresAt, resendAt: r.resendAt });
                setStep("code");
              } else setError(t.errors[r.error]);
            });
          }}
        >
          <label className="block">
            <span className="mb-1.5 block font-medium">{t.emailLabel}</span>
            <input type="email" className="input" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            <span className="mt-1.5 block text-sm text-slate-500">{t.emailHelp}</span>
          </label>
          <label className="block">
            <span className="mb-1.5 block font-medium">{t.reasonLabel}</span>
            <textarea className="input min-h-32" required minLength={3} maxLength={1000} value={reason} onChange={(e) => setReason(e.target.value)} />
            <span className="mt-1.5 flex justify-between gap-3 text-sm text-slate-500">
              <span>{t.reasonHelp}</span>
              <span className="tabular-nums">{reason.length}/1000</span>
            </span>
          </label>
          <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
          <p className="rounded-xl bg-sand-100 p-4 text-sm text-slate-600">{privacyNotice}</p>
          <label className="flex items-start gap-3 text-sm">
            <input type="checkbox" className="mt-1 h-4 w-4 accent-calm-700" checked={agree} onChange={(e) => setAgree(e.target.checked)} required />
            <span>{t.agree}</span>
          </label>
          <button type="submit" className="btn-primary w-full" disabled={pending || !agree}>
            {pending ? t.sending : t.submitUrgent}
          </button>
        </form>
      )}
      {step === "code" && req && (
        <CodeEntry
          lang={lang}
          t={t}
          email={email}
          expiresAt={req.expiresAt}
          resendAt={req.resendAt}
          submitLabel={t.verifyUrgent}
          onVerify={async (code) => {
            const r = await verifyUrgentAction({ id: req.id, code });
            if (r.ok) setStep("done");
            return r;
          }}
          onResend={() => resendUrgentAction({ id: req.id })}
          onFatal={restart}
        />
      )}
    </div>
  );
}
