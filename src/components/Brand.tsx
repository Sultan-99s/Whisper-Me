import Link from "next/link";

// The Whisper-Me logo and wordmark. The name uses the logo's own colours:
// warm (the person whispering) flowing into blue (the listener).

export const brandGradient = "bg-linear-to-r from-orange-400 via-pink-600 via-45% to-calm-600 bg-clip-text text-transparent";
// The same, brighter, for the dark header and footer.
const brandGradientOnDark = "bg-linear-to-r from-orange-300 via-pink-400 via-45% to-sky-400 bg-clip-text text-transparent";

export default function Brand({ href, tagline, size = "md", onDark = false }: { href: string; tagline?: string; size?: "md" | "lg"; onDark?: boolean }) {
  const lg = size === "lg";
  return (
    <Link href={href} className="group flex items-center gap-2.5" aria-label="Whisper-Me">
      <img
        src="/logo-mark.png"
        alt=""
        width={lg ? 56 : 44}
        height={lg ? 56 : 44}
        className={`${lg ? "h-12 w-12 sm:h-14 sm:w-14" : "h-11 w-11"} shrink-0 rounded-full shadow-md ${onDark ? "shadow-pink-500/30 ring-2 ring-snow/20" : "shadow-pink-500/15 ring-1 ring-slate-200/70"} transition-transform duration-300 group-hover:rotate-[-6deg] group-hover:scale-105`}
      />
      <span className="flex flex-col leading-none">
        <span className={`whitespace-nowrap font-brand ${lg ? "text-2xl sm:text-3xl" : "text-[1.4rem]"} font-extrabold tracking-tight ${onDark ? brandGradientOnDark : brandGradient}`}>
          Whisper Me
        </span>
        {tagline && <span className={`mt-1 hidden font-medium tracking-wide sm:block ${lg ? "text-xs" : "text-[11px]"} ${onDark ? "text-snow/60" : "text-slate-500"}`}>{tagline}</span>}
      </span>
    </Link>
  );
}
