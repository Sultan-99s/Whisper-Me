import Link from "next/link";
import { notFound } from "next/navigation";
import Breathing from "@/components/Breathing";
import Icon from "@/components/Icons";
import { isLang, ui } from "@/lib/i18n";
import { wellbeing } from "@/lib/wellbeing-text";

// Calm corner: a breathing exercise and short self-help guides. Static, nothing is tracked.
export default async function CalmPage({ params }: PageProps<"/[lang]/calm">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const t = wellbeing[lang].calm;
  const u = ui[lang];

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <div className="mb-10 text-center">
        <span className="inline-block rounded-full bg-calm-50 px-3 py-1 text-xs font-medium text-calm-800 ring-1 ring-calm-200">{t.badge}</span>
        <h1 className="mt-3 font-brand text-4xl font-extrabold tracking-tight sm:text-5xl">
          <span className="text-gradient">{t.title}</span>
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-balance text-slate-600">{t.intro}</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <section className="card relative overflow-hidden text-center">
          <div className="pointer-events-none absolute -left-20 -top-20 h-64 w-64 rounded-full bg-calm-100 blur-3xl" aria-hidden />
          <div className="pointer-events-none absolute -bottom-20 -right-20 h-64 w-64 rounded-full bg-ocean-100 blur-3xl" aria-hidden />
          <div className="relative">
            <h2 className="font-brand text-2xl font-bold text-calm-900">{t.breathTitle}</h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">{t.breathText}</p>
            <div className="mt-6">
              <Breathing lang={lang} />
            </div>
          </div>
        </section>

        <section className="card">
          <h2 className="font-brand text-2xl font-bold text-calm-900">{t.groundTitle}</h2>
          <p className="mt-2 text-sm text-slate-600">{t.groundText}</p>
          <ol className="mt-5 space-y-3">
            {t.ground.map((g, i) => (
              <li key={g.n} className="flex items-center gap-4 rounded-2xl bg-calm-50 px-4 py-3" style={{ marginLeft: `${i * 6}%` }}>
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-linear-to-br from-calm-500 to-ocean-600 font-brand text-lg font-extrabold text-white shadow-md shadow-calm-600/20">
                  {g.n}
                </span>
                <span className="text-slate-700">{g.text}</span>
              </li>
            ))}
          </ol>
        </section>
      </div>

      <section className="mt-10">
        <h2 className="mb-4 font-brand text-2xl font-bold text-calm-900">{t.guidesTitle}</h2>
        <div className="grid gap-4 md:grid-cols-3">
          {t.guides.map((g, i) => (
            <details key={g.title} className="group card p-5 open:ring-calm-300" open={i === 0}>
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-semibold text-calm-900">
                <span className="flex items-center gap-3">
                  <span className="icon-tile h-9 w-9">
                    <Icon name={(["heart", "smile", "scale"] as const)[i % 3]} className="h-4 w-4" />
                  </span>
                  {g.title}
                </span>
                <span className="text-calm-600 transition-transform group-open:rotate-45" aria-hidden>+</span>
              </summary>
              <ol className="mt-4 space-y-2.5 text-sm text-slate-600">
                {g.steps.map((s, n) => (
                  <li key={n} className="flex gap-2.5">
                    <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-calm-100 text-[11px] font-bold text-calm-700">
                      {(n + 1).toLocaleString(lang === "bn" ? "bn-BD" : "en")}
                    </span>
                    {s}
                  </li>
                ))}
              </ol>
            </details>
          ))}
        </div>
      </section>

      <section className="mt-10 flex flex-col items-start gap-5 rounded-3xl bg-linear-to-br from-night-950 via-night-900 to-night-800 p-8 text-snow sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-brand text-2xl font-bold">{t.moreTitle}</h2>
          <p className="mt-1 text-snow/70">{t.moreText}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={`/${lang}/book`} className="btn-primary px-6">{u.bookCta}</Link>
          <Link href={`/${lang}/urgent`} className="btn-urgent px-6">{u.urgentCta}</Link>
        </div>
      </section>
    </div>
  );
}
