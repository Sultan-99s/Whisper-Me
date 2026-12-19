"use client";

import { THEME_STORAGE_KEY } from "@/lib/theme";

// Light / dark theme toggle. With no saved choice the site follows the device
// setting; themeScript in src/lib/theme.ts applies it before the page is shown.

export function ThemeToggle({ label, className = "", onDark = false }: { label: string; className?: string; onDark?: boolean }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={() => {
        const dark = !document.documentElement.classList.contains("dark");
        document.documentElement.classList.toggle("dark", dark);
        try {
          localStorage.setItem(THEME_STORAGE_KEY, dark ? "dark" : "light");
        } catch {}
      }}
      className={`flex h-10 w-10 items-center justify-center rounded-full ring-1 transition-colors ${onDark ? "text-snow/85 ring-snow/20 hover:bg-snow/10 hover:text-snow" : "text-calm-800 ring-calm-200 hover:bg-calm-50"} ${className}`}
    >
      {/* Both icons are rendered; CSS shows the right one, so server and client HTML match. */}
      <svg viewBox="0 0 24 24" className="h-4.5 w-4.5 dark:hidden" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
        <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
      </svg>
      <svg viewBox="0 0 24 24" className="hidden h-4.5 w-4.5 dark:block" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
      </svg>
    </button>
  );
}
