import { notFound } from "next/navigation";
import Icon from "@/components/Icons";
import SelfCheck from "@/components/SelfCheck";
import { isLang } from "@/lib/i18n";
import { wellbeing } from "@/lib/wellbeing-text";

// Free, anonymous self-check. The page is static and the check runs entirely in the browser.
export default async function SelfCheckPage({ params }: PageProps<"/[lang]/self-check">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const t = wellbeing[lang].selfCheck;

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <div className="mb-8 text-center">
        <span className="inline-block rounded-full bg-calm-50 px-3 py-1 text-xs font-medium text-calm-800 ring-1 ring-calm-200">{t.badge}</span>
        <h1 className="mt-3 font-brand text-4xl font-extrabold tracking-tight sm:text-5xl">
          <span className="text-gradient">{t.title}</span>
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-balance text-slate-600">{t.intro}</p>
      </div>

      <p className="mb-6 flex items-start gap-3 rounded-2xl bg-emerald-50 px-4 py-3 text-sm text-emerald-900 ring-1 ring-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-200 dark:ring-emerald-900">
        <Icon name="lock" className="mt-0.5 h-4 w-4 shrink-0" />
        {t.privacy}
      </p>

      <SelfCheck lang={lang} />

      <p className="mt-8 text-center text-xs leading-relaxed text-slate-500">{t.disclaimer}</p>
    </div>
  );
}
