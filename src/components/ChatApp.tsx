"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { MAX_MESSAGE_LENGTH } from "@/lib/chat-filter";
import { fill, ui, type Lang } from "@/lib/i18n";
import { dhakaToUtc, formatDateTime, formatNumber, formatTime, todayInDhaka } from "@/lib/time";

type Phase = "loading" | "rules" | "lobby" | "starting" | "waiting" | "chatting" | "ended"; // "starting": polling paused until the server confirms
type Lobby = { open: boolean; enabled: boolean; hours: { from: string; to: string } | null; blockedUntil: string | null; online: number; waiting: number };
type Message = { id: number; mine: boolean; body: string; crisis: boolean; at: string };
type ChatText = (typeof ui)[Lang]["chat"];
type ErrorKey = keyof ChatText["errors"];

const RULES_KEY = "wm_chat_rules";
const REASONS = ["harassment", "sexual", "personal_info", "hate", "spam", "self_harm", "other"] as const;

async function api<T>(op: string, data: Record<string, unknown> = {}): Promise<T> {
  const r = await fetch("/api/chat", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ op, ...data }) });
  if (!r.ok) throw new Error(String(r.status));
  return r.json();
}

export default function ChatApp({ lang }: { lang: Lang }) {
  const t = ui[lang].chat;
  const [phase, setPhase] = useState<Phase>("loading");
  const [ended, setEnded] = useState<"partner" | "self" | "reported">("partner");
  const [lobby, setLobby] = useState<Lobby | null>(null);
  const [counts, setCounts] = useState({ online: 0, waiting: 0 });
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<ErrorKey | null>(null);
  const [agreed, setAgreed] = useState(false);
  const [sending, setSending] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);

  const phaseRef = useRef(phase);
  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);
  const lastId = useRef(0);
  const listRef = useRef<HTMLDivElement>(null);

  const refreshLobby = useCallback(async () => {
    try {
      const l = await api<Lobby>("lobby");
      setLobby(l);
      setCounts({ online: l.online, waiting: l.waiting });
    } catch {
      /* the next tick retries */
    }
  }, []);

  // First visit in this tab: show the rules.
  useEffect(() => {
    let alive = true;
    api<Lobby>("lobby")
      .then((l) => {
        if (!alive) return;
        setLobby(l);
        setCounts({ online: l.online, waiting: l.waiting });
      })
      .catch(() => {})
      .finally(() => alive && setPhase(sessionStorage.getItem(RULES_KEY) ? "lobby" : "rules"));
    return () => {
      alive = false;
    };
  }, []);

  // Lobby, rules and ended screens refresh the "people here now" count.
  useEffect(() => {
    if (phase === "starting" || phase === "waiting" || phase === "chatting" || phase === "loading") return;
    const id = setInterval(refreshLobby, 10_000);
    return () => clearInterval(id);
  }, [phase, refreshLobby]);

  // Searching and chatting poll the server.
  useEffect(() => {
    if (phase !== "waiting" && phase !== "chatting") return;
    let stop = false;
    let timer: ReturnType<typeof setTimeout>;
    const tick = async () => {
      try {
        const r = await api<
          { state: "idle" | "waiting"; online: number; waiting: number } | { state: "chatting"; messages: Message[] } | { state: "ended" }
        >("poll", { after: lastId.current });
        if (stop) return;
        setError((e) => (e === "network" ? null : e));
        if (r.state === "chatting") {
          if (phaseRef.current === "waiting") setPhase("chatting");
          if (r.messages.length) {
            lastId.current = Math.max(lastId.current, ...r.messages.map((m) => m.id));
            setMessages((prev) => {
              const seen = new Set(prev.map((m) => m.id));
              return [...prev, ...r.messages.filter((m) => !seen.has(m.id))];
            });
          }
        } else if (r.state === "waiting") {
          setCounts({ online: r.online, waiting: r.waiting });
        } else if (r.state === "ended" || phaseRef.current === "chatting") {
          setEnded("partner");
          setPhase("ended");
          return;
        } else {
          setPhase("lobby"); // the search was cancelled on the server (for example chat was closed)
          refreshLobby();
          return;
        }
      } catch {
        if (!stop) setError("network");
      }
      if (!stop) timer = setTimeout(tick, phaseRef.current === "chatting" ? 1500 : 2000);
    };
    tick();
    return () => {
      stop = true;
      clearTimeout(timer);
    };
  }, [phase, refreshLobby]);

  // Closing the tab ends the chat straight away, so the other person is not left waiting.
  useEffect(() => {
    const onHide = () => {
      if (["starting", "waiting", "chatting"].includes(phaseRef.current)) {
        navigator.sendBeacon("/api/chat", JSON.stringify({ op: "leave" }));
      }
    };
    window.addEventListener("pagehide", onHide);
    return () => window.removeEventListener("pagehide", onHide);
  }, []);

  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, phase]);

  const start = async () => {
    setError(null);
    setMessages([]);
    setDraft("");
    lastId.current = 0;
    setPhase("starting");
    try {
      const r = await api<{ ok: boolean; error?: string }>("start");
      if (r.ok) setPhase("waiting");
      else {
        if (r.error === "too_fast") setError("too_fast");
        else if (r.error === "closed") setError("closed");
        setPhase("lobby");
        refreshLobby();
      }
    } catch {
      setError("network");
      setPhase("lobby");
    }
  };

  const leave = async (reason: "self" | null) => {
    try {
      await api("leave");
    } catch {
      /* the server also ends silent chats on its own */
    }
    if (reason) {
      setEnded(reason);
      setPhase("ended");
    } else {
      setPhase("lobby");
      refreshLobby();
    }
  };

  const send = async () => {
    const text = draft.trim();
    if (!text || sending) return;
    setSending(true);
    setError(null);
    try {
      const r = await api<{ ok: true; message: Message } | { ok: false; error: string }>("send", { text });
      if (r.ok) {
        setDraft("");
        lastId.current = Math.max(lastId.current, r.message.id);
        setMessages((prev) => (prev.some((m) => m.id === r.message.id) ? prev : [...prev, r.message]));
      } else if (r.error === "blocked") {
        setPhase("lobby");
        refreshLobby();
      } else if (r.error in t.errors) {
        setError(r.error as ErrorKey);
      }
    } catch {
      setError("network");
    } finally {
      setSending(false);
    }
  };

  const crisis = messages.some((m) => m.crisis);
  const n = (v: number) => formatNumber(v, lang);
  const hhmm = (time: string) => formatTime(dhakaToUtc(todayInDhaka(), time), lang);

  const onlinePill = (
    <span className="inline-flex items-center gap-2 rounded-full bg-calm-50 px-3 py-1 text-sm text-calm-800 ring-1 ring-calm-200">
      <span className="relative flex h-2 w-2">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-calm-500 opacity-60" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-calm-600" />
      </span>
      {fill(t.online, { n: n(counts.online) })}
    </span>
  );

  // ---------------------------------------------------------------- screens

  if (phase === "loading") return <div className="card h-64 animate-pulse" />;

  if (phase === "rules") {
    return (
      <div className="card">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-semibold text-calm-900">{t.rulesTitle}</h2>
          {onlinePill}
        </div>
        <ul className="space-y-3">
          {t.rules.map((rule) => (
            <li key={rule} className="flex gap-3 text-slate-700">
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-calm-600" aria-hidden />
              {rule}
            </li>
          ))}
        </ul>
        <label className="mt-6 flex items-start gap-3 rounded-xl bg-sand-100 p-4 text-sm">
          <input type="checkbox" className="mt-1 h-4 w-4 accent-calm-700" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
          <span>{t.ageConfirm}</span>
        </label>
        <button
          type="button"
          className="btn-primary mt-5 w-full"
          disabled={!agreed}
          onClick={() => {
            sessionStorage.setItem(RULES_KEY, "1");
            setPhase("lobby");
          }}
        >
          {t.agree}
        </button>
      </div>
    );
  }

  if (phase === "lobby" || phase === "ended") {
    const blocked = lobby?.blockedUntil;
    return (
      <div className="card text-center">
        {phase === "ended" && (
          <div className="mb-6 rounded-xl bg-sand-100 p-5">
            <h2 className="text-lg font-semibold text-calm-900">{t.endedTitle}</h2>
            <p className="mt-1 text-slate-600">{ended === "partner" ? t.endedPartner : ended === "self" ? t.endedSelf : t.reportedDone}</p>
          </div>
        )}
        {onlinePill}
        {lobby && lobby.waiting > 0 && <p className="mt-2 text-sm text-slate-500">{fill(t.waitingNow, { n: n(lobby.waiting) })}</p>}

        {error && error !== "network" && <p role="alert" className="mx-auto mt-4 max-w-md rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-800">{t.errors[error]}</p>}

        {!lobby ? (
          <div className="mx-auto mt-6 h-12 w-48 animate-pulse rounded-xl bg-slate-100" />
        ) : blocked ? (
          <p className="mx-auto mt-6 max-w-md rounded-xl bg-rose-50 p-4 text-rose-800">{fill(t.blocked, { until: formatDateTime(new Date(blocked), lang) })}</p>
        ) : !lobby.enabled ? (
          <p className="mx-auto mt-6 max-w-md text-slate-600">{t.disabled}</p>
        ) : !lobby.open ? (
          <p className="mx-auto mt-6 max-w-md text-slate-600">
            {t.closed} {lobby.hours && fill(t.closedHours, { from: hhmm(lobby.hours.from), to: hhmm(lobby.hours.to) })}
          </p>
        ) : (
          <button type="button" className="btn-primary mt-6 px-10" onClick={start}>
            {phase === "ended" ? t.newChat : t.start}
          </button>
        )}
        {lobby?.hours && lobby.open && <p className="mt-4 text-xs text-slate-500">{fill(t.closedHours, { from: hhmm(lobby.hours.from), to: hhmm(lobby.hours.to) })}</p>}
      </div>
    );
  }

  if (phase === "waiting" || phase === "starting") {
    return (
      <div className="card text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center" aria-hidden>
          <span className="absolute h-16 w-16 animate-ping rounded-full bg-calm-200 opacity-50" />
          <span className="relative h-10 w-10 rounded-full bg-calm-600" />
        </div>
        <p className="mt-6 text-lg font-medium text-calm-900" role="status">{t.searching}</p>
        <p className="mt-2 text-sm text-slate-500">{fill(t.online, { n: n(counts.online) })}</p>
        {error === "network" && <p className="mt-3 text-sm text-amber-700">{t.errors.network}</p>}
        <button type="button" className="btn-secondary mt-6" onClick={() => leave(null)}>
          {t.cancel}
        </button>
      </div>
    );
  }

  // chatting
  return (
    <div className="card flex flex-col p-0!">
      <div className="flex items-center justify-between gap-2 border-b border-slate-200/70 px-4 py-3">
        <span className="flex items-center gap-2 font-medium text-slate-800">
          <span className="h-2.5 w-2.5 rounded-full bg-calm-600" aria-hidden /> {t.stranger}
        </span>
        <div className="flex items-center gap-1.5">
          <button type="button" className="rounded-lg px-3 py-1.5 text-sm text-calm-800 ring-1 ring-calm-200 hover:bg-calm-50" onClick={start}>
            {t.next}
          </button>
          <button type="button" className="rounded-lg px-3 py-1.5 text-sm text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50" onClick={() => window.confirm(t.confirmLeave) && leave("self")}>
            {t.leave}
          </button>
          <button type="button" className="rounded-lg px-3 py-1.5 text-sm text-rose-700 ring-1 ring-rose-200 hover:bg-rose-50" onClick={() => setReportOpen(true)}>
            {t.report}
          </button>
        </div>
      </div>

      {crisis && (
        <div role="alert" className="border-b border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900">
          {t.crisis}{" "}
          <Link href={`/${lang}/urgent`} target="_blank" className="font-medium underline">
            {t.crisisLink}
          </Link>
        </div>
      )}

      <div ref={listRef} className="h-[55vh] min-h-72 space-y-2 overflow-y-auto px-4 py-4" aria-live="polite">
        <p className="mx-auto w-fit rounded-full bg-sand-100 px-3 py-1 text-center text-xs text-slate-500">{t.connected}</p>
        {messages.map((m) => (
          <div key={m.id} className={`flex ${m.mine ? "justify-end" : "justify-start"}`}>
            <p
              className={`max-w-[80%] whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2 ${
                m.mine ? "rounded-br-md bg-calm-700 text-white" : "rounded-bl-md bg-slate-100 text-slate-900"
              }`}
            >
              <span className="sr-only">{m.mine ? t.you : t.stranger}: </span>
              {m.body}
            </p>
          </div>
        ))}
      </div>

      <form
        className="border-t border-slate-200/70 p-3"
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
      >
        {error && <p role="alert" className={`mb-2 rounded-lg px-3 py-1.5 text-sm ${error === "network" ? "bg-amber-100 text-amber-800" : "bg-rose-50 text-rose-800"}`}>{t.errors[error]}</p>}
        <div className="flex items-end gap-2">
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              // Enter sends; Shift+Enter adds a line. Bangla keyboards compose letters first, so wait for that.
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                send();
              }
            }}
            rows={1}
            maxLength={MAX_MESSAGE_LENGTH}
            placeholder={t.placeholder}
            aria-label={t.placeholder}
            className="input max-h-32 min-h-12 resize-none py-2.5"
            autoFocus
          />
          <button type="submit" className="btn-primary h-12 shrink-0 px-5" disabled={!draft.trim() || sending}>
            {t.send}
          </button>
        </div>
        {draft.length > MAX_MESSAGE_LENGTH - 80 && (
          <p className="mt-1 text-right text-xs text-slate-500">
            {n(draft.length)} / {n(MAX_MESSAGE_LENGTH)}
          </p>
        )}
      </form>

      {reportOpen && (
        <ReportDialog
          t={t}
          onClose={() => setReportOpen(false)}
          onSent={() => {
            setReportOpen(false);
            setEnded("reported");
            setPhase("ended");
          }}
        />
      )}
    </div>
  );
}

function ReportDialog({ t, onClose, onSent }: { t: ChatText; onClose: () => void; onSent: () => void }) {
  const [reason, setReason] = useState<(typeof REASONS)[number]>("harassment");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    ref.current?.showModal();
  }, []);

  return (
    <dialog ref={ref} onClose={onClose} className="m-auto w-[min(32rem,calc(100%-2rem))] rounded-2xl bg-surface p-0 text-slate-800 shadow-xl backdrop:bg-slate-900/50">
      <form
        className="p-6"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          try {
            await api("report", { reason, note });
          } catch {
            /* the chat still ends below */
          }
          onSent();
        }}
      >
        <h2 className="text-lg font-semibold text-calm-900">{t.reportTitle}</h2>
        <p className="mt-1 text-sm text-slate-600">{t.reportText}</p>
        <fieldset className="mt-4 space-y-2">
          {REASONS.map((r) => (
            <label key={r} className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm ring-1 ring-slate-200 has-[:checked]:bg-calm-50 has-[:checked]:ring-calm-500">
              <input type="radio" name="reason" value={r} checked={reason === r} onChange={() => setReason(r)} className="accent-calm-700" />
              {t.reportReasons[r]}
            </label>
          ))}
        </fieldset>
        <label className="mt-4 block text-sm">
          <span className="mb-1 block text-slate-600">{t.reportNote}</span>
          <textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} rows={2} className="input resize-none text-sm" />
        </label>
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" className="btn-secondary px-4 py-2 text-sm" onClick={onClose}>
            {t.cancel}
          </button>
          <button type="submit" className="btn px-4 py-2 text-sm bg-rose-600 text-white hover:bg-rose-700" disabled={busy}>
            {t.reportSend}
          </button>
        </div>
      </form>
    </dialog>
  );
}
