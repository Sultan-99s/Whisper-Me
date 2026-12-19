"use client";

import { useEffect, useState } from "react";

type Toast = { ok: boolean; message: string };
const listeners = new Set<(t: Toast) => void>();

/** Shows a short message in the corner. Works even if the form that sent it has disappeared. */
export function toast(t: Toast) {
  listeners.forEach((l) => l(t));
}

export default function Toaster() {
  const [items, setItems] = useState<(Toast & { id: number })[]>([]);

  useEffect(() => {
    let next = 0;
    const listener = (t: Toast) => {
      const id = ++next;
      setItems((all) => [...all, { ...t, id }]);
      setTimeout(() => setItems((all) => all.filter((i) => i.id !== id)), t.ok ? 4000 : 8000);
    };
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }, []);

  return (
    <div aria-live="polite" className="fixed inset-x-4 bottom-4 z-50 flex flex-col items-end gap-2 sm:left-auto">
      {items.map((t) => (
        <div
          key={t.id}
          role="status"
          className={`max-w-sm rounded-xl px-4 py-3 text-sm shadow-lg ring-1 ${t.ok ? "bg-calm-800 text-white ring-calm-900" : "bg-rose-50 text-rose-800 ring-rose-200"}`}
        >
          {t.message}
        </div>
      ))}
    </div>
  );
}
