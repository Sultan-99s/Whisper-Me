"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Lang } from "@/lib/i18n";

export default function LangSwitch({ lang, label }: { lang: Lang; label: string }) {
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
      className="rounded-full px-3 py-1.5 text-sm font-medium text-calm-800 ring-1 ring-calm-200 hover:bg-calm-50"
    >
      {label}
    </Link>
  );
}
