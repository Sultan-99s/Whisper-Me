import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import "../globals.css";
import { bengali, inter, outfit } from "../fonts";
import Brand from "@/components/Brand";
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
  icons: { icon: [{ url: "/favicon-48.png", sizes: "48x48", type: "image/png" }, { url: "/icon-512.png", sizes: "512x512", type: "image/png" }], apple: "/apple-touch-icon.png" },
};

export default async function PublicLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const t = ui[lang];

  return (
    <html lang={lang} className={`${inter.variable} ${bengali.variable} ${outfit.variable}`} suppressHydrationWarning>
      <body className="flex min-h-screen flex-col">
        <Script id="theme" strategy="beforeInteractive">{themeScript}</Script>
        <header className="sticky top-0 z-30 border-b border-snow/10 bg-linear-to-r from-night-950/95 via-night-900/95 to-night-800/95 shadow-lg shadow-night-950/20 backdrop-blur-md">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:py-4">
            <Brand href={`/${lang}`} tagline={t.tagline} size="lg" onDark />
            <nav className="flex items-center gap-1 sm:gap-2">
              <Link href={`/${lang}/book`} className="hidden rounded-xl px-3.5 py-2.5 text-[15px] font-medium text-snow/80 transition-colors hover:bg-snow/10 hover:text-snow md:inline">
                {t.navBook}
              </Link>
              <Link href={`/${lang}/self-check`} className="hidden rounded-xl px-3.5 py-2.5 text-[15px] font-medium text-snow/80 transition-colors hover:bg-snow/10 hover:text-snow lg:inline">
                {t.navSelfCheck}
              </Link>
              <Link href={`/${lang}/chat`} className="hidden rounded-xl px-3.5 py-2.5 text-[15px] font-medium text-indigo-200 transition-colors hover:bg-snow/10 hover:text-snow md:inline">
                {t.navChat}
              </Link>
              <Link
                href={`/${lang}/urgent`}
                className="hidden items-center gap-2 rounded-xl bg-rose-500/15 px-3.5 py-2.5 text-[15px] font-medium text-rose-300 ring-1 ring-rose-400/40 transition-colors hover:bg-rose-500/25 hover:text-snow sm:inline-flex"
              >
                <span className="relative flex h-2 w-2" aria-hidden>
                  <span className="absolute h-full w-full animate-ping rounded-full bg-rose-400 opacity-60" />
                  <span className="relative h-2 w-2 rounded-full bg-rose-400" />
                </span>
                {t.navUrgent}
              </Link>
              <ThemeToggle label={t.toggleTheme} onDark />
              <LangSwitch lang={lang} label={t.switchLang} onDark />
            </nav>
          </div>
        </header>

        <main className="flex-1">{children}</main>

        <footer className="relative mt-10 overflow-hidden bg-linear-to-br from-night-950 via-night-900 to-night-800 text-sm text-snow/70">
          <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-pink-500/10 blur-3xl" aria-hidden />
          <div className="pointer-events-none absolute -bottom-24 left-10 h-72 w-72 rounded-full bg-sky-500/10 blur-3xl" aria-hidden />
          <div className="relative mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:grid-cols-3">
            <div>
              <Brand href={`/${lang}`} tagline={t.tagline} size="lg" onDark />
              <p className="mt-4 max-w-xs leading-relaxed">{t.footerPrivacy}</p>
            </div>
            <nav className="flex flex-col gap-2.5 sm:items-center">
              <Link href={`/${lang}/book`} className="w-fit font-medium text-snow/85 hover:text-snow">{t.navBook}</Link>
              <Link href={`/${lang}/self-check`} className="w-fit font-medium text-snow/85 hover:text-snow">{t.navSelfCheck}</Link>
              <Link href={`/${lang}/calm`} className="w-fit font-medium text-snow/85 hover:text-snow">{t.navCalm}</Link>
              <Link href={`/${lang}/chat`} className="w-fit font-medium text-indigo-200 hover:text-snow">{t.navChat}</Link>
              <Link href={`/${lang}/urgent`} className="w-fit font-medium text-rose-300 hover:text-snow">{t.navUrgent}</Link>
            </nav>
            <div className="sm:text-right">
              <p className="inline-flex items-start gap-2 rounded-2xl bg-rose-500/10 px-4 py-3 text-left font-medium text-rose-300 ring-1 ring-rose-400/30">
                <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-rose-400" aria-hidden />
                {t.footerEmergency}
              </p>
            </div>
          </div>
          <div className="relative border-t border-snow/10">
            <p className="mx-auto max-w-6xl px-4 py-4 text-xs text-snow/45">Whisper Me · {t.tagline}</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
