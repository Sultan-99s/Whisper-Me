import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import "../globals.css";
import { bengali, inter } from "../fonts";
import LangSwitch from "@/components/LangSwitch";
import Script from "next/script";
import { ThemeToggle } from "@/components/Theme";
import { themeScript } from "@/lib/theme";
import { isLang, LANGS, ui } from "@/lib/i18n";

export function generateStaticParams() {
  return LANGS.map((lang) => ({ lang }));
}

export const metadata: Metadata = {
  title: "Whisper-Me | Anonymous counseling",
  description: "Free, anonymous counseling appointments. No account, no name, no personal details.",
  icons: { icon: "/icon.svg" },
};

export default async function PublicLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const t = ui[lang];

  return (
    <html lang={lang} className={`${inter.variable} ${bengali.variable}`} suppressHydrationWarning>
      <body className="flex min-h-screen flex-col">
        <Script id="theme" strategy="beforeInteractive">{themeScript}</Script>
        <header className="border-b border-slate-200/70 bg-surface/80 backdrop-blur">
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3">
            <Link href={`/${lang}`} className="flex items-center gap-2 text-lg font-semibold text-calm-800">
              <img src="/icon.svg" alt="" className="h-8 w-8" />
              {t.siteName}
            </Link>
            <nav className="flex items-center gap-1 sm:gap-3">
              <Link href={`/${lang}/book`} className="hidden rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-calm-50 sm:inline">
                {t.navBook}
              </Link>
              <Link href={`/${lang}/urgent`} className="hidden rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-calm-50 sm:inline">
                {t.navUrgent}
              </Link>
              <Link href={`/${lang}/chat`} className="hidden rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-calm-50 sm:inline">
                {t.navChat}
              </Link>
              <ThemeToggle label={t.toggleTheme} />
              <LangSwitch lang={lang} label={t.switchLang} />
            </nav>
          </div>
        </header>

        <main className="flex-1">{children}</main>

        <footer className="border-t border-slate-200/70 bg-surface">
          <div className="mx-auto flex max-w-5xl flex-col gap-2 px-4 py-6 text-sm text-slate-600 sm:flex-row sm:items-center sm:justify-between">
            <p className="font-medium text-rose-700">{t.footerEmergency}</p>
            <p>{t.footerPrivacy}</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
