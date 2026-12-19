import { connection } from "next/server";
import Link from "next/link";
import type { ChatReportStatus } from "@prisma/client";
import { blockFromReportAction, deleteReportAction, reviewReportAction } from "@/app/admin/chat-actions";
import ActionForm, { Submit } from "@/components/admin/ActionForm";
import { dangerBtn, ghostBtn, PageTitle, Panel, smallBtn, smallInput } from "@/components/admin/ui";
import { first } from "@/lib/admin-data";
import { prisma } from "@/lib/db";
import { ui } from "@/lib/i18n";
import { formatDateTime, formatTime } from "@/lib/time";

export const instant = false;

const TABS: { key: string; label: string; statuses: ChatReportStatus[] }[] = [
  { key: "new", label: "New", statuses: ["NEW"] },
  { key: "reviewed", label: "Reviewed", statuses: ["REVIEWED"] },
  { key: "actioned", label: "Blocked", statuses: ["ACTIONED"] },
  { key: "all", label: "All", statuses: ["NEW", "REVIEWED", "ACTIONED"] },
];
const REASON_LABEL = ui.en.chat.reportReasons as Record<string, string>;
const STATUS_STYLE: Record<ChatReportStatus, string> = {
  NEW: "bg-rose-600 text-white",
  REVIEWED: "bg-slate-200 text-slate-700",
  ACTIONED: "bg-calm-100 text-calm-800",
};
const STATUS_LABEL: Record<ChatReportStatus, string> = { NEW: "New", REVIEWED: "Reviewed", ACTIONED: "Blocked" };
type Line = { from: "reporter" | "reported"; body: string; at: string };

export default async function ChatReportsPage({ searchParams }: PageProps<"/admin/chat/reports">) {
  await connection(); // always render at request time
  const sp = await searchParams;
  const tab = TABS.find((t) => t.key === first(sp.tab)) ?? TABS[0];
  const now = new Date();
  const [reports, counts] = await Promise.all([
    prisma.chatReport.findMany({ where: { status: { in: tab.statuses } }, orderBy: { createdAt: tab.key === "new" ? "asc" : "desc" }, take: 100 }),
    prisma.chatReport.groupBy({ by: ["status"], _count: true }),
  ]);
  const count = (s: ChatReportStatus[]) => counts.filter((c) => s.includes(c.status)).reduce((n, c) => n + c._count, 0);

  // How often each reported person has been reported, and whether they are blocked now.
  const ids = [...new Set(reports.map((r) => r.reportedId))];
  const [history, blocks] = await Promise.all([
    prisma.chatReport.groupBy({ by: ["reportedId"], where: { reportedId: { in: ids } }, _count: true }),
    prisma.chatBlock.findMany({ where: { clientId: { in: ids }, until: { gt: now } }, select: { clientId: true, until: true } }),
  ]);
  const timesReported = new Map(history.map((h) => [h.reportedId, h._count]));
  const blockedUntil = new Map(blocks.map((b) => [b.clientId, b.until]));

  return (
    <div className="max-w-4xl">
      <PageTitle>Chat reports</PageTitle>
      <div className="mb-4 flex rounded-lg bg-surface p-1 ring-1 ring-slate-200 w-fit">
        {TABS.map((t) => (
          <Link key={t.key} href={`/admin/chat/reports?tab=${t.key}`} className={`rounded-md px-3 py-1.5 text-sm ${t.key === tab.key ? "bg-calm-700 text-white" : "text-slate-600"}`}>
            {t.label} <span className="opacity-70">({count(t.statuses)})</span>
          </Link>
        ))}
      </div>

      {reports.length === 0 ? (
        <Panel><p className="text-sm text-slate-500">No reports here.</p></Panel>
      ) : (
        <div className="space-y-4">
          {reports.map((r) => {
            const lines = (r.transcript as Line[]) ?? [];
            const times = timesReported.get(r.reportedId) ?? 1;
            const until = blockedUntil.get(r.reportedId);
            return (
              <Panel key={r.id} className={r.status === "NEW" ? "ring-2 ring-rose-200" : ""}>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_STYLE[r.status]}`}>{STATUS_LABEL[r.status]}</span>
                    <span className="font-medium">{REASON_LABEL[r.reason] ?? r.reason}</span>
                  </div>
                  <span className="text-xs text-slate-500">
                    {formatDateTime(r.createdAt, "en")} · deleted {formatDateTime(r.expiresAt, "en")}
                  </span>
                </div>

                <p className="mb-3 text-sm text-slate-600">
                  Reported visitor <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">#{r.reportedId.slice(0, 8)}</code> · reported{" "}
                  <strong className={times > 1 ? "text-rose-700" : ""}>{times}×</strong> in the kept reports
                  {until && <> · <span className="text-calm-700">blocked until {formatDateTime(until, "en")}</span></>}
                </p>
                {r.note && <p className="mb-3 rounded-xl bg-amber-100 px-4 py-2 text-sm text-amber-900"><span className="font-medium">Reporter&apos;s note:</span> {r.note}</p>}

                <div className="mb-4 max-h-80 space-y-1.5 overflow-y-auto rounded-xl bg-sand-100 p-3">
                  {lines.length === 0 ? (
                    <p className="text-sm text-slate-500">No messages were sent before the report.</p>
                  ) : (
                    lines.map((l, i) => (
                      <div key={i} className={`flex ${l.from === "reporter" ? "justify-end" : "justify-start"}`}>
                        <div className={`max-w-[80%] rounded-xl px-3 py-1.5 text-sm ${l.from === "reporter" ? "bg-surface text-slate-700 ring-1 ring-slate-200" : "bg-rose-100 text-rose-900"}`}>
                          <p className="text-[10px] font-medium uppercase tracking-wide opacity-70">
                            {l.from === "reporter" ? "Reporter" : "Reported"} · {formatTime(new Date(l.at), "en")}
                          </p>
                          <p className="whitespace-pre-wrap break-words">{l.body}</p>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                <div className="flex flex-wrap items-end gap-2">
                  {!until && (
                    <ActionForm action={blockFromReportAction} className="flex flex-wrap items-end gap-2 rounded-xl bg-sand-100 p-2">
                      <input type="hidden" name="id" value={r.id} />
                      <select name="length" defaultValue="7d" className={`${smallInput} w-auto`} aria-label="Block length">
                        <option value="24h">24 hours</option>
                        <option value="7d">7 days</option>
                        <option value="30d">30 days</option>
                        <option value="forever">Permanently</option>
                      </select>
                      <label className="flex items-center gap-1.5 px-1 text-xs text-slate-600" title="Mobile networks often share one address between many people, so this can block others too.">
                        <input type="checkbox" name="network" className="accent-calm-700" /> also block network
                      </label>
                      <Submit className={smallBtn}>Block</Submit>
                    </ActionForm>
                  )}
                  {r.status === "NEW" && (
                    <ActionForm action={reviewReportAction}>
                      <input type="hidden" name="id" value={r.id} />
                      <Submit className={ghostBtn}>No action needed</Submit>
                    </ActionForm>
                  )}
                  <ActionForm action={deleteReportAction} confirm="Delete this report now?">
                    <input type="hidden" name="id" value={r.id} />
                    <Submit className={dangerBtn}>Delete</Submit>
                  </ActionForm>
                </div>
              </Panel>
            );
          })}
        </div>
      )}
    </div>
  );
}
