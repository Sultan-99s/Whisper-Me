"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import Icon from "@/components/Icons";
import { MAX_MESSAGE_LENGTH } from "@/lib/chat-filter";
import { fill, ui, type Lang } from "@/lib/i18n";
import { dhakaToUtc, formatDateTime, formatNumber, formatTime, todayInDhaka } from "@/lib/time";

type Phase = "loading" | "intro" | "starting" | "waiting" | "chatting" | "ended"; // "starting": polling paused until the server confirms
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
      .finally(() => {
        if (!alive) return;
        setAgreed(Boolean(sessionStorage.getItem(RULES_KEY)));
        setPhase("intro");
      });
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
          setPhase("intro"); // the search was cancelled on the server (for example chat was closed)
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
        setPhase("intro");
        refreshLobby();
      }
    } catch {
      setError("network");
      setPhase("intro");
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
      setPhase("intro");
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
        setPhase("intro");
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
    <span className="inline-flex items-center gap-2 rounded-full bg-ocean-50 px-3 py-1 text-sm font-medium text-ocean-800 ring-1 ring-ocean-200">
      <span className="relative flex h-2 w-2">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-60" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
      </span>
      {fill(t.online, { n: n(counts.online) })}
    </span>
  );

  // What the start card shows instead of the button when chat can't be used.
  const blocked = lobby?.blockedUntil;
  const unavailable = !lobby
    ? null
    : blocked
      ? fill(t.blocked, { until: formatDateTime(new Date(blocked), lang) })
      : !lobby.enabled
        ? t.disabled
        : !lobby.open
          ? `${t.closed} ${lobby.hours ? fill(t.closedHours, { from: hhmm(lobby.hours.from), to: hhmm(lobby.hours.to) }) : ""}`
          : null;

  const startCard = (
    <div className="card ring-ocean-200 lg:sticky lg:top-24">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold text-ocean-900">{phase === "ended" ? t.endedTitle : t.readyTitle}</h2>
        {onlinePill}
      </div>
      {phase === "ended" && (
        <p className="mt-2 rounded-xl bg-ocean-50 px-4 py-3 text-sm text-slate-700">
          {ended === "partner" ? t.endedPartner : ended === "self" ? t.endedSelf : t.reportedDone}
        </p>
      )}
      {lobby && lobby.waiting > 0 && <p className="mt-2 text-sm text-slate-500">{fill(t.waitingNow, { n: n(lobby.waiting) })}</p>}

      <h3 className="mt-5 text-sm font-semibold uppercase tracking-wide text-slate-500">{t.rulesTitle}</h3>
      <ul className="mt-3 space-y-2.5">
        {t.rules.map((rule) => (
          <li key={rule} className="flex gap-2.5 text-sm text-slate-700">
            <Icon name="check" className="mt-0.5 h-4 w-4 shrink-0 text-ocean-600" />
            {rule}
          </li>
        ))}
      </ul>

      {error && error !== "network" && <p role="alert" className="mt-4 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-800">{t.errors[error]}</p>}

      {!lobby ? (
        <div className="mt-5 h-12 animate-pulse rounded-xl bg-slate-100" />
      ) : unavailable ? (
        <p className={`mt-5 rounded-xl p-4 text-sm ${blocked ? "bg-rose-50 text-rose-800" : "bg-sand-100 text-slate-700"}`}>{unavailable}</p>
      ) : (
        <>
          <label className="mt-5 flex items-start gap-3 rounded-xl bg-ocean-50 p-3.5 text-sm text-slate-700 ring-1 ring-ocean-100">
            <input type="checkbox" className="mt-0.5 h-4 w-4 accent-ocean-600" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
            <span>{t.ageConfirm}</span>
          </label>
          <button
            type="button"
            className="btn-ocean mt-4 w-full"
            disabled={!agreed}
            onClick={() => {
              sessionStorage.setItem(RULES_KEY, "1");
              start();
            }}
          >
            <Icon name="chat" />
            {phase === "ended" ? t.newChat : t.start}
          </button>
          {lobby.hours && <p className="mt-3 text-center text-xs text-slate-500">{fill(t.closedHours, { from: hhmm(lobby.hours.from), to: hhmm(lobby.hours.to) })}</p>}
        </>
      )}
    </div>
  );

  // ---------------------------------------------------------------- screens

  if (phase === "loading") return <div className="card h-80 animate-pulse" />;

  if (phase === "intro" || phase === "ended") {
    return (
      // One start card: after "Our aim" on phones, in its own column on wide screens.
      <div className="grid items-start gap-6 lg:grid-cols-5">
        <section className="card lg:col-span-3">
          <span className="icon-tile bg-ocean-100 text-ocean-700">
            <Icon name="heart" />
          </span>
          <h2 className="mt-4 text-xl font-semibold text-ocean-900">{t.aimTitle}</h2>
          <p className="mt-2 leading-relaxed text-slate-600">{t.aim}</p>
        </section>
        <div className="lg:col-span-2 lg:col-start-4 lg:row-span-2 lg:row-start-1">{startCard}</div>
        <section className="lg:col-span-3">
          <h2 className="mb-3 text-xl font-semibold text-ocean-900">{t.helpsTitle}</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {t.helps.map((h) => (
              <div key={h.title} className="card p-5!">
                <span className="icon-tile h-10 w-10 bg-ocean-100 text-ocean-700">
                  <Icon name={h.icon} />
                </span>
                <h3 className="mt-3 font-semibold text-slate-900">{h.title}</h3>
                <p className="mt-1 text-sm text-slate-600">{h.text}</p>
              </div>
            ))}
          </div>
          <p className="mt-4 rounded-xl bg-sand-100 p-4 text-sm text-slate-600">
            {t.notCounseling}{" "}
            <Link href={`/${lang}/book`} className="font-medium text-calm-700 underline">
              {ui[lang].bookCta}
            </Link>
          </p>
        </section>
      </div>
    );
  }

  if (phase === "waiting" || phase === "starting") {
    return (
      <div className="card mx-auto max-w-xl py-12 text-center">
        <div className="relative mx-auto flex h-28 w-28 items-center justify-center" aria-hidden>
          <span className="absolute inset-0 animate-ping rounded-full bg-ocean-200 opacity-40" />
          <span className="absolute inset-4 animate-pulse rounded-full bg-ocean-100" />
          <span className="relative flex h-14 w-14 items-center justify-center rounded-full bg-linear-to-br from-ocean-500 to-ocean-700 text-white shadow-lg shadow-ocean-600/30">
            <Icon name="user" className="h-7 w-7" />
          </span>
        </div>
        <p className="mt-6 text-lg font-semibold text-ocean-900" role="status">{t.searching}</p>
        <p className="mt-2 text-sm text-slate-500">{fill(t.online, { n: n(counts.online) })}</p>
        {error === "network" && <p className="mt-3 text-sm text-amber-700">{t.errors.network}</p>}
        <button type="button" className="btn-secondary mt-7" onClick={() => leave(null)}>
          {t.cancel}
        </button>
      </div>
    );
  }

  // chatting
  const actionBtn = "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium ring-1 transition-colors";
  return (
    <div className="mx-auto flex max-w-3xl flex-col overflow-hidden rounded-3xl bg-surface shadow-lg shadow-ocean-900/5 ring-1 ring-slate-200/70">
      <div className="flex items-center justify-between gap-3 border-b border-slate-200/70 bg-linear-to-r from-ocean-50 to-surface px-4 py-3">
        <div className="flex items-center gap-3">
          <span className="relative flex h-10 w-10 items-center justify-center rounded-full bg-linear-to-br from-ocean-500 to-ocean-700 text-white">
            <Icon name="user" />
            <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full bg-emerald-500 ring-2 ring-surface" aria-hidden />
          </span>
          <div className="leading-tight">
            <p className="font-semibold text-slate-900">{t.stranger}</p>
            <p className="text-xs text-slate-500">{t.status}</p>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <button type="button" className={`${actionBtn} text-ocean-800 ring-ocean-200 hover:bg-ocean-50`} onClick={start} title={t.next}>
            <Icon name="next" className="h-4 w-4" />
            <span className="hidden sm:inline">{t.next}</span>
          </button>
          <button type="button" className={`${actionBtn} text-slate-700 ring-slate-200 hover:bg-slate-50`} onClick={() => window.confirm(t.confirmLeave) && leave("self")} title={t.leave}>
            <Icon name="leave" className="h-4 w-4" />
            <span className="hidden sm:inline">{t.leave}</span>
          </button>
          <button type="button" className={`${actionBtn} text-rose-700 ring-rose-200 hover:bg-rose-50`} onClick={() => setReportOpen(true)} title={t.report}>
            <Icon name="flag" className="h-4 w-4" />
            <span className="hidden sm:inline">{t.report}</span>
          </button>
        </div>
      </div>

      {crisis && (
        <div role="alert" className="flex gap-2 border-b border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900">
          <Icon name="alert" className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            {t.crisis}{" "}
            <Link href={`/${lang}/urgent`} target="_blank" className="font-semibold underline">
              {t.crisisLink}
            </Link>
          </p>
        </div>
      )}

      <div ref={listRef} className="h-[58vh] min-h-80 space-y-1.5 overflow-y-auto bg-ocean-50/40 px-4 py-5" aria-live="polite">
        <div className="mb-4 text-center">
          <p className="mx-auto w-fit rounded-full bg-surface px-3 py-1 text-xs font-medium text-ocean-800 shadow-sm ring-1 ring-ocean-100">{t.connected}</p>
          <p className="mt-1.5 text-[11px] text-slate-400">{t.deletedNote}</p>
        </div>
        {messages.map((m, i) => {
          const firstOfGroup = i === 0 || messages[i - 1].mine !== m.mine;
          return (
            <div key={m.id} className={`flex ${m.mine ? "justify-end" : "justify-start"} ${firstOfGroup ? "pt-2" : ""}`}>
              <div
                className={`max-w-[78%] rounded-2xl px-3.5 py-2 shadow-sm ${
                  m.mine ? "rounded-br-md bg-linear-to-br from-ocean-500 to-ocean-700 text-white" : "rounded-bl-md bg-surface text-slate-900 ring-1 ring-slate-200/70"
                }`}
              >
                <span className="sr-only">{m.mine ? t.you : t.stranger}: </span>
                <p className="whitespace-pre-wrap break-words">{m.body}</p>
                <p className={`mt-0.5 text-right text-[10px] ${m.mine ? "text-white/70" : "text-slate-400"}`}>{formatTime(new Date(m.at), lang)}</p>
              </div>
            </div>
          );
        })}
      </div>

      <form
        className="border-t border-slate-200/70 bg-surface p-3"
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
      >
        {error && <p role="alert" className={`mb-2 rounded-lg px-3 py-1.5 text-sm ${error === "network" ? "bg-amber-100 text-amber-800" : "bg-rose-50 text-rose-800"}`}>{t.errors[error]}</p>}
        <div className="flex items-end gap-2 rounded-3xl bg-sand-100 p-1.5 ring-1 ring-slate-200 focus-within:ring-2 focus-within:ring-ocean-500">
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
            className="max-h-32 min-h-10 flex-1 resize-none bg-transparent px-3 py-2 text-slate-900 placeholder-slate-400 outline-none"
            autoFocus
          />
          <button
            type="submit"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-ocean-600 text-white shadow-sm transition hover:bg-ocean-700 disabled:opacity-40"
            disabled={!draft.trim() || sending}
            aria-label={t.send}
            title={t.send}
          >
            <Icon name="send" className="h-[18px] w-[18px]" />
          </button>
        </div>
        {draft.length > MAX_MESSAGE_LENGTH - 80 && (
          <p className="mt-1 pr-2 text-right text-xs text-slate-500">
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
    <dialog ref={ref} onClose={onClose} className="m-auto w-[min(32rem,calc(100%-2rem))] rounded-3xl bg-surface p-0 text-slate-800 shadow-xl backdrop:bg-slate-900/50">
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
        <h2 className="flex items-center gap-2 text-lg font-semibold text-rose-700"><Icon name="flag" className="h-5 w-5" />{t.reportTitle}</h2>
        <p className="mt-1 text-sm text-slate-600">{t.reportText}</p>
        <fieldset className="mt-4 space-y-2">
          {REASONS.map((r) => (
            <label key={r} className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm ring-1 ring-slate-200 has-[:checked]:bg-ocean-50 has-[:checked]:ring-ocean-500">
              <input type="radio" name="reason" value={r} checked={reason === r} onChange={() => setReason(r)} className="accent-ocean-600" />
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
