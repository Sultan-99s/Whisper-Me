import Link from "next/link";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import FeedbackForm from "@/components/FeedbackForm";
import Icon from "@/components/Icons";
import { first } from "@/lib/admin-data";
import { checkFeedbackLink } from "@/lib/feedback";
import { isLang } from "@/lib/i18n";
import { wellbeing } from "@/lib/wellbeing-text";

// Reached only from the link emailed after a session.
export const instant = false;

export default async function FeedbackPage({ params, searchParams }: PageProps<"/[lang]/feedback">) {
  await connection(); // the link is checked on each visit
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const sp = await searchParams;
  const appointmentId = first(sp.a);
  const token = first(sp.t);
  const state = await checkFeedbackLink(appointmentId, token);
  const t = wellbeing[lang].feedback;

  return (
    <div className="mx-auto max-w-xl px-4 py-12">
      {state === "ok" ? (
        <FeedbackForm lang={lang} appointmentId={appointmentId} token={token} />
      ) : (
        <div className="card text-center">
          <span className="icon-tile mx-auto">
            <Icon name={state === "used" ? "check" : "alert"} />
          </span>
          <h1 className="mt-4 font-brand text-2xl font-bold text-calm-900">{state === "used" ? t.usedTitle : t.invalidTitle}</h1>
          <p className="mt-2 text-slate-600">{state === "used" ? t.usedText : t.invalidText}</p>
          <Link href={`/${lang}`} className="btn-primary mt-6 px-6">{t.home}</Link>
        </div>
      )}
    </div>
  );
}
