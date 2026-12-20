"use client";

import { useEffect, useState } from "react";
import { fill, type Lang } from "@/lib/i18n";
import { wellbeing } from "@/lib/wellbeing-text";

// Breathe in 4 s, hold 4 s, breathe out 6 s. A longer out-breath calms the body.
const PHASES = [
  { key: "in", seconds: 4, scale: 1 },
  { key: "hold", seconds: 4, scale: 1 },
  { key: "out", seconds: 6, scale: 0.55 },
] as const;

export default function Breathing({ lang }: { lang: Lang }) {
  const t = wellbeing[lang].calm;
  const num = (n: number) => n.toLocaleString(lang === "bn" ? "bn-BD" : "en");
  const [running, setRunning] = useState(false);
  // step counts phases since start; left is the seconds remaining in the current phase.
  const [{ step, left }, setClock] = useState({ step: 0, left: 0 });

  const phase = PHASES[step % PHASES.length];
  const rounds = Math.floor(step / PHASES.length);

  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => {
      setClock((c) => (c.left > 1 ? { ...c, left: c.left - 1 } : { step: c.step + 1, left: PHASES[(c.step + 1) % PHASES.length].seconds }));
    }, 1000);
    return () => clearInterval(timer);
  }, [running]);

  const toggle = () => {
    if (running) {
      setRunning(false);
      return;
    }
    setClock({ step: 0, left: PHASES[0].seconds });
    setRunning(true);
  };

  const scale = running ? phase.scale : 0.7;
  const label = running ? t.phases[phase.key] : t.phases.ready;

  return (
    <div className="flex flex-col items-center">
      <div className="relative grid h-72 w-72 place-items-center sm:h-80 sm:w-80">
        <div className="absolute inset-0 rounded-full border border-dashed border-calm-300/60" aria-hidden />
        <div
          className="absolute inset-4 rounded-full bg-linear-to-br from-calm-400 via-ocean-500 to-pink-400 opacity-90 shadow-2xl shadow-calm-600/30"
          style={{ transform: `scale(${scale})`, transition: `transform ${running ? phase.seconds : 0.6}s ease-in-out` }}
          aria-hidden
        />
        <div
          className="absolute inset-4 rounded-full bg-calm-300/30 blur-2xl"
          style={{ transform: `scale(${scale * 1.1})`, transition: `transform ${running ? phase.seconds : 0.6}s ease-in-out` }}
          aria-hidden
        />
        <div className="relative max-w-40 text-center text-snow" aria-live="polite">
          <p className={`font-brand font-bold drop-shadow ${running ? "text-2xl" : "text-lg leading-snug"}`}>{label}</p>
          {running && <p className="mt-1 font-brand text-4xl font-extrabold drop-shadow">{num(left)}</p>}
        </div>
      </div>
      <div className="mt-6 flex items-center gap-4">
        <button type="button" onClick={toggle} className={`${running ? "btn-secondary" : "btn-primary"} px-8`}>
          {running ? t.pause : t.start}
        </button>
        {rounds > 0 && <span className="text-sm text-slate-500">{fill(t.rounds, { n: num(rounds) })}</span>}
      </div>
    </div>
  );
}
