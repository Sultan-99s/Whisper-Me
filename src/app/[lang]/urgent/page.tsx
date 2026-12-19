import { connection } from "next/server";
import { notFound } from "next/navigation";
import UrgentFlow from "@/components/UrgentFlow";
import { isLang, ui } from "@/lib/i18n";
import { getContent } from "@/lib/settings";

export const instant = false;

export default async function UrgentPage({ params }: PageProps<"/[lang]/urgent">) {
  await connection(); // always render at request time
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const c = await getContent(lang);

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="mb-3 text-3xl font-bold text-calm-900">{ui[lang].urgentTitle}</h1>
      <p className="mb-4 text-slate-600">{c.urgentIntro}</p>
      <p className="mb-6 rounded-xl bg-rose-50 p-4 font-medium text-rose-900">{c.emergencyNotice}</p>
      <UrgentFlow lang={lang} privacyNotice={c.privacyNotice} />
    </div>
  );
}
