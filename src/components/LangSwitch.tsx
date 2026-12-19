"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Lang } from "@/lib/i18n";

export default function LangSwitch({ lang, label, onDark = false }: { lang: Lang; label: string; onDark?: boolean }) {
  const pathname = usePathname();
  const other: Lang = lang === "bn" ? "en" : "bn";
  const href = pathname.replace(/^\/(bn|en)(?=\/|$)/, `/${other}`);
  return (
    <Link
      href={href}
      lang={other}
      onClick={() => {
        document.cookie = `wm_lang=${other}; path=/; max-age=31536000; samesite=lax`;
      }}
      className={`rounded-full px-4 py-2 text-sm font-medium ring-1 transition-colors ${onDark ? "text-snow/90 ring-snow/20 hover:bg-snow/10 hover:text-snow" : "text-calm-800 ring-calm-200 hover:bg-calm-50"}`}
    >
      {label}
    </Link>
  );
}
