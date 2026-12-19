import { connection } from "next/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isLang, ui } from "@/lib/i18n";
import { getContent } from "@/lib/settings";

// Website text is editable by the admin, so it is read from the database on each visit.
export const instant = false;

export default async function Home({ params }: PageProps<"/[lang]">) {
  await connection(); // always render at request time
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const t = ui[lang];
  const c = await getContent(lang);

  return (
    <div className="mx-auto max-w-5xl px-4">
      <section className="py-14 text-center sm:py-20">
        <h1 className="text-balance text-4xl font-bold tracking-tight text-calm-900 sm:text-5xl">{c.heroTitle}</h1>
        <p className="mx-auto mt-5 max-w-2xl text-balance text-lg text-slate-600">{c.heroText}</p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Link href={`/${lang}/book`} className="btn-primary px-8">
            {t.bookCta}
          </Link>
          <Link href={`/${lang}/urgent`} className="btn-secondary px-8">
            {t.urgentCta}
          </Link>
        </div>
      </section>

      <section className="card mb-6">
        <h2 className="text-xl font-semibold text-calm-900">{t.howTitle}</h2>
        <ol className="mt-4 grid gap-4 sm:grid-cols-3">
          {t.howSteps.map((step, i) => (
            <li key={step} className="flex gap-3 rounded-xl bg-calm-50 p-4">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-calm-700 font-semibold text-white">
                {(i + 1).toLocaleString(lang === "bn" ? "bn-BD" : "en")}
              </span>
              <span className="text-slate-700">{step}</span>
            </li>
          ))}
        </ol>
        <p className="mt-4 text-slate-600">{c.joinTips}</p>
      </section>

      <section className="card mb-6 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-semibold text-calm-900">{t.chatHomeTitle}</h2>
          <p className="mt-2 max-w-xl text-slate-600">{t.chatHomeText}</p>
        </div>
        <Link href={`/${lang}/chat`} className="btn-secondary shrink-0">
          {t.chatHomeCta}
        </Link>
      </section>

      <div className="mb-14 grid gap-6 sm:grid-cols-2">
        <section className="card">
          <h2 className="text-xl font-semibold text-calm-900">{t.privacyTitle}</h2>
          <p className="mt-3 text-slate-600">{c.privacyNotice}</p>
        </section>
        <section className="card bg-rose-50 ring-rose-200">
          <h2 className="text-xl font-semibold text-rose-800">{t.emergencyTitle}</h2>
          <p className="mt-3 text-rose-900">{c.emergencyNotice}</p>
        </section>
      </div>
    </div>
  );
}
