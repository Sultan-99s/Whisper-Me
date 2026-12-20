import { connection } from "next/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import Icon from "@/components/Icons";
import { approvedFeedback } from "@/lib/feedback";
import { isLang, ui } from "@/lib/i18n";
import { getContent } from "@/lib/settings";

// Website text is editable by the admin, so it is read from the database on each visit.
export const instant = false;

export default async function Home({ params }: PageProps<"/[lang]">) {
  await connection(); // always render at request time
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const t = ui[lang];
  const [c, voices] = await Promise.all([getContent(lang), approvedFeedback(6)]);
  const num = (n: number) => n.toLocaleString(lang === "bn" ? "bn-BD" : "en");

  return (
    <div className="overflow-x-clip">
      {/* Hero */}
      <section className="relative">
        {/* Slowly drifting colour blobs behind the hero */}
        <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden" aria-hidden>
          <div className="absolute -left-24 top-10 h-80 w-80 animate-blob rounded-full bg-calm-200/60 blur-3xl" />
          <div className="absolute right-0 top-0 h-96 w-96 animate-blob rounded-full bg-ocean-200/60 blur-3xl [animation-delay:-6s]" />
          <div className="absolute bottom-0 left-1/3 h-72 w-72 animate-blob rounded-full bg-sky-200/50 blur-3xl [animation-delay:-12s] dark:bg-sky-900/30" />
        </div>

        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-14 sm:py-20 lg:grid-cols-[1.1fr_1fr]">
          <div className="text-center lg:text-left">
            <span className="inline-flex animate-fade-up items-center gap-2 rounded-full bg-surface/80 px-4 py-1.5 text-sm font-medium text-calm-800 shadow-sm ring-1 ring-calm-200 backdrop-blur">
              <span className="relative flex h-2 w-2">
                <span className="absolute h-full w-full animate-ping rounded-full bg-calm-500 opacity-60" />
                <span className="relative h-2 w-2 rounded-full bg-calm-500" />
              </span>
              {t.heroBadge}
            </span>
            <h1 className="mt-6 animate-fade-up text-balance font-brand text-4xl font-extrabold tracking-tight text-calm-900 [animation-delay:80ms] sm:text-6xl">
              <span className="text-gradient">{c.heroTitle}</span>
            </h1>
            <p className="mx-auto mt-5 max-w-xl animate-fade-up text-balance text-lg text-slate-600 [animation-delay:160ms] lg:mx-0">{c.heroText}</p>
            <div className="mt-9 flex animate-fade-up flex-col justify-center gap-3 [animation-delay:240ms] sm:flex-row lg:justify-start">
              <Link href={`/${lang}/book`} className="btn-primary px-7">
                <Icon name="calendar" />
                {t.bookCta}
              </Link>
              <Link href={`/${lang}/urgent`} className="btn-urgent px-7">
                <Icon name="alert" />
                {t.urgentCta}
              </Link>
            </div>
            <ul className="mt-7 flex animate-fade-up flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-slate-600 [animation-delay:320ms] lg:justify-start">
              {t.trust.map((item) => (
                <li key={item} className="flex items-center gap-1.5">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-calm-100 text-calm-700">
                    <Icon name="check" className="h-3 w-3" strokeWidth={3} />
                  </span>
                  {item}
                </li>
              ))}
            </ul>
          </div>

          {/* Illustration: an anonymous conversation */}
          <div className="relative mx-auto w-full max-w-md animate-fade-up [animation-delay:200ms]" aria-hidden>
            <div className="absolute inset-6 -z-10 rounded-[2.5rem] bg-linear-to-br from-calm-500 to-ocean-600 opacity-25 blur-2xl" />
            <div className="animate-float rounded-[2rem] bg-surface/85 p-5 shadow-2xl shadow-calm-900/10 ring-1 ring-slate-200/70 backdrop-blur-xl">
              <div className="flex items-center gap-3 border-b border-slate-200/70 pb-4">
                <img src="/logo-mark.png" alt="" width={40} height={40} className="h-10 w-10 rounded-full ring-1 ring-slate-200/70" />
                <div className="flex-1">
                  <p className="font-semibold text-slate-900">{t.heroChat.label}</p>
                  <p className="flex items-center gap-1.5 text-xs text-slate-500">
                    <span className="h-2 w-2 rounded-full bg-emerald-500" /> {t.heroChat.counselor}
                  </p>
                </div>
                <span className="icon-tile h-9 w-9 rounded-full">
                  <Icon name="lock" className="h-4 w-4" />
                </span>
              </div>
              <div className="space-y-3 pt-4">
                <div className="flex justify-end">
                  <p className="max-w-[85%] rounded-2xl rounded-br-md bg-slate-100 px-4 py-2.5 text-sm text-slate-800">{t.heroChat.them}</p>
                </div>
                <div className="flex items-end gap-2">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-linear-to-br from-calm-500 to-ocean-600 text-white">
                    <Icon name="heart" className="h-3.5 w-3.5" />
                  </span>
                  <p className="max-w-[85%] rounded-2xl rounded-bl-md bg-linear-to-br from-calm-600 to-ocean-600 px-4 py-2.5 text-sm text-white shadow-md shadow-calm-600/20">{t.heroChat.us}</p>
                </div>
                <div className="flex items-end gap-2 pl-9">
                  <span className="flex gap-1 rounded-2xl rounded-bl-md bg-slate-100 px-4 py-3">
                    <span className="h-1.5 w-1.5 animate-typing rounded-full bg-slate-500" />
                    <span className="h-1.5 w-1.5 animate-typing rounded-full bg-slate-500 [animation-delay:150ms]" />
                    <span className="h-1.5 w-1.5 animate-typing rounded-full bg-slate-500 [animation-delay:300ms]" />
                  </span>
                </div>
              </div>
            </div>
            <span className="absolute -left-6 -top-5 hidden animate-float items-center gap-2 rounded-2xl bg-surface px-3.5 py-2 text-sm font-medium text-slate-800 shadow-xl shadow-calm-900/10 ring-1 ring-slate-200/70 [animation-delay:-2s] sm:flex">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400">
                <Icon name="mask" className="h-3.5 w-3.5" />
              </span>
              {t.heroChat.badgeA}
            </span>
            <span className="absolute -bottom-5 -right-2 hidden animate-float items-center gap-2 rounded-2xl bg-surface px-3.5 py-2 text-sm font-medium text-slate-800 shadow-xl shadow-calm-900/10 ring-1 ring-slate-200/70 [animation-delay:-4s] sm:flex">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-ocean-100 text-ocean-700">
                <Icon name="heart" className="h-3.5 w-3.5" />
              </span>
              {t.heroChat.badgeB}
            </span>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4">
        {/* Promise band */}
        <section className="reveal relative mb-16 overflow-hidden rounded-3xl bg-linear-to-br from-night-950 via-night-900 to-night-800 p-6 text-snow shadow-2xl shadow-night-950/30 sm:p-10">
          <div className="pointer-events-none absolute inset-0" aria-hidden>
            <div className="absolute -left-24 -top-24 h-72 w-72 rounded-full bg-sky-400/20 blur-3xl" />
            <div className="absolute -bottom-28 right-10 h-72 w-72 rounded-full bg-pink-500/15 blur-3xl" />
            <div className="absolute left-[18%] top-1/2 h-80 w-80 -translate-x-1/2 -translate-y-1/2 animate-spin-slow rounded-full border border-dashed border-snow/10" />
          </div>

          <div className="relative grid items-center gap-8 md:grid-cols-[1fr_1.15fr] md:gap-12">
            <div>
              <p className={`text-sm font-semibold text-sky-300 ${lang === "en" ? "uppercase tracking-[0.2em]" : ""}`}>{t.promise.title}</p>
              <p className="mt-3 bg-linear-to-r from-orange-300 via-pink-400 to-sky-400 bg-clip-text font-brand text-7xl font-extrabold leading-none tracking-tight text-transparent sm:text-8xl">
                {num(100)}%
              </p>
              {/* The words take turns; screen readers get them all at once. */}
              <p className="sr-only">{t.promise.cycle.join(", ")}</p>
              <div className="mt-2 h-[1.25em] overflow-hidden font-brand text-3xl font-bold sm:text-4xl" aria-hidden>
                <div className="animate-word-cycle">
                  {[...t.promise.cycle, t.promise.cycle[0]].map((w, i) => (
                    <div key={i} className="h-[1.25em] leading-[1.25em]">{w}</div>
                  ))}
                </div>
              </div>
              <p className="mt-4 max-w-sm text-snow/70">{t.promise.lead}</p>
            </div>

            <ul className="grid gap-3">
              {[
                { icon: "smile" as const, ...t.promise.friendly, tile: "bg-sky-400/15 text-sky-300" },
                { icon: "heart" as const, ...t.promise.supportive, tile: "bg-pink-400/15 text-pink-400" },
              ].map((p) => (
                <li key={p.title} className="flex items-center gap-4 rounded-2xl bg-snow/5 p-4 ring-1 ring-snow/10 backdrop-blur transition hover:bg-snow/10">
                  <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl ${p.tile}`}>
                    <Icon name={p.icon} className="h-6 w-6" />
                  </span>
                  <div>
                    <p className="font-brand text-lg font-bold">{p.title}</p>
                    <p className="text-sm text-snow/65">{p.text}</p>
                  </div>
                </li>
              ))}
              <li className="relative flex items-center gap-4 overflow-hidden rounded-2xl bg-linear-to-r from-sky-500/25 via-indigo-500/20 to-pink-500/25 p-4 ring-1 ring-snow/20">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-snow text-night-900">
                  <Icon name="scale" className="h-6 w-6" />
                </span>
                <div>
                  <p className="font-brand text-lg font-bold">
                    <span className="mr-1.5 text-2xl font-extrabold text-sky-300">{num(0)}%</span>
                    {t.promise.judgement.title}
                  </p>
                  <p className="text-sm text-snow/75">{t.promise.judgement.text}</p>
                </div>
              </li>
            </ul>
          </div>
        </section>

        {/* Why us */}
        <section className="reveal mb-16">
          <div className="mb-8 text-center">
            <h2 className="font-brand text-3xl font-bold tracking-tight text-calm-900 sm:text-4xl">{t.whyTitle}</h2>
            <p className="mt-3 text-lg text-slate-600">{t.whyText}</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {t.whyItems.map((item) => (
              <div
                key={item.title}
                className="card group relative overflow-hidden transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-calm-900/10 hover:ring-calm-200"
              >
                <div className="pointer-events-none absolute -right-10 -top-10 h-28 w-28 rounded-full bg-calm-100 opacity-0 blur-2xl transition-opacity duration-300 group-hover:opacity-100" aria-hidden />
                <span className="icon-tile transition-transform duration-300 group-hover:scale-110">
                  <Icon name={item.icon} />
                </span>
                <h3 className="mt-4 font-semibold text-calm-900">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.text}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Free self-help tools */}
        <section className="reveal mb-16">
          <div className="mb-8 text-center">
            <h2 className="font-brand text-3xl font-bold tracking-tight text-calm-900 sm:text-4xl">{t.toolsTitle}</h2>
            <p className="mx-auto mt-3 max-w-2xl text-balance text-slate-600">{t.toolsText}</p>
          </div>
          <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
            <Link
              href={`/${lang}/self-check`}
              className="group relative overflow-hidden rounded-3xl bg-linear-to-br from-calm-600 via-calm-700 to-ocean-700 p-8 text-white shadow-xl shadow-calm-700/20 transition duration-300 hover:-translate-y-1 hover:shadow-2xl dark:from-calm-100 dark:via-calm-100 dark:to-ocean-100"
            >
              <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/10 transition-transform duration-500 group-hover:scale-110 dark:bg-calm-500/10" aria-hidden />
              {/* A small preview of the check: four answer chips */}
              <div className="pointer-events-none absolute -bottom-6 right-6 hidden w-56 rotate-[-6deg] space-y-2 opacity-90 transition-transform duration-500 group-hover:rotate-[-3deg] sm:block" aria-hidden>
                {[0, 1, 2, 3].map((n) => (
                  <div key={n} className={`flex items-center gap-2 rounded-xl px-3 py-2 text-xs ${n === 1 ? "bg-white text-calm-800 dark:bg-calm-600 dark:text-white" : "bg-white/15 text-white/80 dark:bg-calm-500/15 dark:text-slate-600"}`}>
                    <span className={`h-4 w-4 rounded-full ${n === 1 ? "bg-calm-600 dark:bg-white" : "bg-white/30 dark:bg-calm-500/30"}`} />
                    <span className="h-2 flex-1 rounded-full bg-current opacity-30" />
                  </div>
                ))}
              </div>
              <div className="relative max-w-md">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold ring-1 ring-white/25 dark:bg-calm-500/15 dark:text-calm-800 dark:ring-calm-500/30">
                  <Icon name="heart" className="h-3.5 w-3.5" /> {t.toolSelf.badge}
                </span>
                <h3 className="mt-4 font-brand text-2xl font-bold sm:text-3xl dark:text-calm-900">{t.toolSelf.title}</h3>
                <p className="mt-3 text-white/85 dark:text-slate-600">{t.toolSelf.text}</p>
                <span className="mt-6 inline-flex items-center gap-2 rounded-2xl bg-white px-5 py-3 font-semibold text-calm-700 shadow-lg dark:bg-calm-600 dark:text-white">
                  {t.toolSelf.cta} <span aria-hidden className="transition-transform group-hover:translate-x-1">→</span>
                </span>
              </div>
            </Link>
            <Link href={`/${lang}/calm`} className="group card relative overflow-hidden transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-calm-900/10">
              {/* Breathing rings */}
              <div className="pointer-events-none absolute -right-10 -top-10 grid h-44 w-44 place-items-center" aria-hidden>
                <span className="absolute h-full w-full animate-ping rounded-full bg-ocean-200/40 [animation-duration:4s]" />
                <span className="absolute h-2/3 w-2/3 rounded-full bg-linear-to-br from-calm-300 to-ocean-400 opacity-60" />
              </div>
              <span className="icon-tile relative">
                <Icon name="smile" />
              </span>
              <h3 className="relative mt-4 font-brand text-2xl font-bold text-calm-900">{t.toolCalm.title}</h3>
              <p className="relative mt-2 text-slate-600">{t.toolCalm.text}</p>
              <span className="relative mt-5 inline-flex items-center gap-1.5 font-semibold text-calm-700">
                {t.toolCalm.cta} <span aria-hidden className="transition-transform group-hover:translate-x-1">→</span>
              </span>
            </Link>
          </div>
        </section>

        {/* How it works */}
        <section className="reveal card mb-6 p-8">
          <h2 className="text-2xl font-bold tracking-tight text-calm-900">{t.howTitle}</h2>
          <ol className="relative mt-6 grid gap-4 sm:grid-cols-3">
            <span className="pointer-events-none absolute left-[16%] right-[16%] top-8 hidden h-0.5 bg-linear-to-r from-calm-200 via-ocean-200 to-calm-200 sm:block" aria-hidden />
            {t.howSteps.map((step, i) => (
              <li key={step} className="relative flex flex-col items-center gap-3 rounded-2xl p-4 text-center">
                <span className="relative flex h-10 w-10 items-center justify-center rounded-full bg-linear-to-br from-calm-500 to-ocean-600 font-bold text-white shadow-lg shadow-calm-600/30 ring-4 ring-surface">
                  {num(i + 1)}
                </span>
                <span className="text-slate-700">{step}</span>
              </li>
            ))}
          </ol>
          <p className="mt-4 rounded-2xl bg-calm-50 p-4 text-slate-600">{c.joinTips}</p>
        </section>

        {/* Talk to a stranger */}
        <section className="reveal relative mb-6 overflow-hidden rounded-3xl bg-linear-to-br from-ocean-600 to-calm-700 p-8 text-white shadow-xl shadow-ocean-700/20 sm:flex sm:items-center sm:justify-between sm:gap-6 dark:from-ocean-100 dark:to-calm-100">
          <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-white/10 dark:bg-ocean-500/10" aria-hidden />
          <div className="relative flex items-start gap-4">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/15 ring-1 ring-white/25 dark:bg-ocean-500/20 dark:text-ocean-900 dark:ring-ocean-500/30">
              <Icon name="chat" className="h-7 w-7" />
            </span>
            <div>
              <h2 className="text-2xl font-bold tracking-tight dark:text-ocean-900">{t.chatHomeTitle}</h2>
              <p className="mt-2 max-w-xl text-white/85 dark:text-slate-600">{t.chatHomeText}</p>
            </div>
          </div>
          <Link
            href={`/${lang}/chat`}
            className="btn relative mt-6 shrink-0 bg-white font-semibold text-ocean-700 shadow-lg hover:bg-ocean-50 sm:mt-0 dark:bg-ocean-600 dark:text-white"
          >
            {t.chatHomeCta}
            <span aria-hidden>→</span>
          </Link>
        </section>

        {/* Anonymous feedback, approved by the admin */}
        {voices.length > 0 && (
          <section className="reveal my-16">
            <div className="mb-8 text-center">
              <h2 className="font-brand text-3xl font-bold tracking-tight text-calm-900 sm:text-4xl">{t.voicesTitle}</h2>
              <p className="mx-auto mt-3 max-w-2xl text-balance text-slate-600">{t.voicesText}</p>
            </div>
            <div className={`columns-1 gap-5 sm:columns-2 ${voices.length > 4 ? "lg:columns-3" : "mx-auto max-w-4xl"}`}>
              {voices.map((v, i) => (
                <figure key={v.id} className="card relative mb-5 break-inside-avoid p-6">
                  <span className="absolute right-5 top-2 font-brand text-6xl leading-none text-calm-100" aria-hidden>&rdquo;</span>
                  <blockquote lang={v.lang} className="relative leading-relaxed text-slate-700">{v.body}</blockquote>
                  <figcaption className="mt-4 flex items-center gap-2.5 text-sm font-medium text-slate-500">
                    <span className={`grid h-8 w-8 place-items-center rounded-full text-white ${["bg-linear-to-br from-calm-500 to-ocean-600", "bg-linear-to-br from-pink-400 to-ocean-500", "bg-linear-to-br from-sky-400 to-calm-600"][i % 3]}`}>
                      <Icon name="mask" className="h-4 w-4" />
                    </span>
                    {t.voicesAnon}
                  </figcaption>
                </figure>
              ))}
            </div>
            <p className="mt-2 text-center text-sm text-slate-500">{t.voicesHow}</p>
          </section>
        )}

        <div className="reveal mb-16 grid gap-6 sm:grid-cols-2">
          <section className="card">
            <div className="flex items-center gap-3">
              <span className="icon-tile">
                <Icon name="lock" />
              </span>
              <h2 className="text-xl font-semibold text-calm-900">{t.privacyTitle}</h2>
            </div>
            <p className="mt-4 text-slate-600">{c.privacyNotice}</p>
          </section>
          <section className="card bg-rose-50 ring-rose-200">
            <div className="flex items-center gap-3">
              <span className="icon-tile bg-none bg-rose-100 text-rose-700">
                <Icon name="alert" />
              </span>
              <h2 className="text-xl font-semibold text-rose-800">{t.emergencyTitle}</h2>
            </div>
            <p className="mt-4 text-rose-900">{c.emergencyNotice}</p>
            <Link href={`/${lang}/urgent`} className="btn-urgent mt-5 px-5 py-2.5 text-sm">
              {t.urgentCta}
            </Link>
          </section>
        </div>
      </div>
    </div>
  );
}
