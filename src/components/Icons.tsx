import type { SVGProps } from "react";

// Small line icons (24×24, currentColor) for the public pages.

const base = (props: SVGProps<SVGSVGElement>) => ({
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
  className: "h-5 w-5",
  ...props,
});

const paths: Record<string, React.ReactNode> = {
  mask: (
    <>
      <path d="M3 3l18 18" />
      <path d="M10.6 5.1A10.4 10.4 0 0 1 12 5c5 0 9 4.5 10 7-.4 1-1.3 2.4-2.6 3.7M6.5 6.6C4.6 7.9 3.1 9.8 2 12c1 2.5 5 7 10 7 1.8 0 3.4-.6 4.8-1.4" />
      <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
    </>
  ),
  minimal: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2.5" />
      <path d="M3 7.5l9 6 9-6" />
    </>
  ),
  lock: (
    <>
      <path d="M12 3l7.5 3v5.5c0 4.6-3.2 8.3-7.5 9.5-4.3-1.2-7.5-4.9-7.5-9.5V6L12 3Z" />
      <rect x="9" y="10.5" width="6" height="5" rx="1" />
      <path d="M10.2 10.5V9.2a1.8 1.8 0 0 1 3.6 0v1.3" />
    </>
  ),
  erase: (
    <>
      <path d="M4 7h16M9.5 7V5h5v2M6.5 7l1 12.5h9l1-12.5" />
      <path d="M10.5 11v5M13.5 11v5" />
    </>
  ),
  check: <path d="M5 12.5l4.2 4.2L19 7" />,
  chat: (
    <>
      <path d="M4 5.5h11a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2H9l-4 3v-3H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2Z" />
      <path d="M17 9.5h3a2 2 0 0 1 2 2v4.5a2 2 0 0 1-2 2h-1v2.5L15.5 18H12" />
    </>
  ),
  calendar: (
    <>
      <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
      <path d="M3.5 10h17M8 3v4M16 3v4M8.5 14h2M13.5 14h2M8.5 17h2" />
    </>
  ),
  heart: <path d="M12 20s-7.5-4.6-7.5-10.3C4.5 7 6.5 5 9 5c1.3 0 2.4.6 3 1.6.6-1 1.7-1.6 3-1.6 2.5 0 4.5 2 4.5 4.7C19.5 15.4 12 20 12 20Z" />,
  next: (
    <>
      <path d="M4 12a8 8 0 0 1 13.7-5.6L20 8.5" />
      <path d="M20 4v4.5h-4.5" />
      <path d="M20 12a8 8 0 0 1-13.7 5.6L4 15.5" />
      <path d="M4 20v-4.5h4.5" />
    </>
  ),
  leave: (
    <>
      <path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4" />
      <path d="M10 16l-4-4 4-4M6 12h10" />
    </>
  ),
  flag: (
    <>
      <path d="M5 21V4" />
      <path d="M5 4h11l-2 4 2 4H5" />
    </>
  ),
  send: (
    <>
      <path d="M21 3L10.5 13.5" />
      <path d="M21 3l-6.5 18-4-7.5L3 9.5 21 3Z" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8.5" r="3.5" />
      <path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5" />
    </>
  ),
  gift: (
    <>
      <rect x="3.5" y="8" width="17" height="4" rx="1" />
      <path d="M5 12v8h14v-8M12 8v12" />
      <path d="M12 8c-1.5-3.5-5.5-3.5-5.5-1 0 1.4 2.5 1 5.5 1Zm0 0c1.5-3.5 5.5-3.5 5.5-1 0 1.4-2.5 1-5.5 1Z" />
    </>
  ),
  smile: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M8.5 14c.9 1.4 2.1 2 3.5 2s2.6-.6 3.5-2M9 9.5v.5M15 9.5v.5" />
    </>
  ),
  scale: (
    <>
      <path d="M12 4v16M8 20h8M5 7h14" />
      <path d="M5 7l-2.5 6a2.5 2.5 0 0 0 5 0L5 7ZM19 7l-2.5 6a2.5 2.5 0 0 0 5 0L19 7Z" />
    </>
  ),
  pulse: <path d="M3 12h4l2.5-6 4 12 2.5-6H21" />,
  bolt: <path d="M13 2.5 4.5 13.5H12l-1 8 8.5-11H12l1-8Z" />,
  repeat: (
    <>
      <path d="M17 2.5l3 3-3 3" />
      <path d="M4 11.5v-1a5 5 0 0 1 5-5h11M7 21.5l-3-3 3-3" />
      <path d="M20 12.5v1a5 5 0 0 1-5 5H4" />
    </>
  ),
  cloud: (
    <>
      <path d="M7 17.5a4.5 4.5 0 1 1 .9-8.9 6 6 0 0 1 11.5 2.4 3.3 3.3 0 0 1-.9 6.5H7Z" />
      <path d="M9 21l1-2M13 21l1-2" />
    </>
  ),
  users: (
    <>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 20c.6-3.5 3.2-5.5 6.5-5.5s5.9 2 6.5 5.5" />
      <path d="M16 4.7a3.5 3.5 0 0 1 0 6.6M18 14.8c2 .6 3.2 2.3 3.5 5.2" />
    </>
  ),
  wave: <path d="M2 12c2.5-6 5-6 7.5 0s5 6 7.5 0 3.5-4.5 5-3" />,
  flame: (
    <>
      <path d="M12 21.5c-4 0-7-2.8-7-6.6 0-3.3 2.3-5.4 3.6-7.8.4 1.6 1.3 2.6 2.4 3.1C11 6.9 12.6 4.2 15 2.5c-.3 3.2 4 5.6 4 11.4 0 4.4-3 7.6-7 7.6Z" />
      <path d="M12 21.5c-1.7 0-3-1.3-3-3 0-2 2-3 3-4.8 1 1.8 3 2.8 3 4.8 0 1.7-1.3 3-3 3Z" />
    </>
  ),
  leaf: (
    <>
      <path d="M12 7.5c-1.5-1.7-4-2.4-6-1.3C3.3 7.8 3.5 12.3 5 15.4c1.4 2.9 3.6 5.6 7 4.6 3.4 1 5.6-1.7 7-4.6 1.5-3.1 1.7-7.6-1-9.2-2-1.1-4.5-.4-6 1.3Z" />
      <path d="M12 7.5c0-2 .8-3.7 2.5-5" />
    </>
  ),
  alert: (
    <>
      <path d="M12 3.5l9.5 16.5h-19L12 3.5Z" />
      <path d="M12 10v4.5M12 17.2v.1" />
    </>
  ),
};

export type IconName = keyof typeof paths;

export default function Icon({ name, ...props }: { name: string } & SVGProps<SVGSVGElement>) {
  return <svg {...base(props)}>{paths[name] ?? null}</svg>;
}
