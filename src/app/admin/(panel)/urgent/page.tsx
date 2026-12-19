import { connection } from "next/server";
import Link from "next/link";
import type { UrgentStatus } from "@prisma/client";
import { approveUrgentAction, deleteUrgentAction, replyUrgentAction } from "@/app/admin/actions";
import ActionForm, { Submit } from "@/components/admin/ActionForm";
import { dangerBtn, ghostBtn, PageTitle, Panel, smallBtn, smallInput, StatusBadge } from "@/components/admin/ui";
import { first } from "@/lib/admin-data";
import { prisma } from "@/lib/db";
import { formatDateTime } from "@/lib/time";

export const instant = false;

const TABS: { key: string; label: string; statuses: UrgentStatus[] }[] = [
  { key: "new", label: "New", statuses: ["NEW"] },
  { key: "approved", label: "Approved", statuses: ["APPROVED"] },
  { key: "replied", label: "Replied", statuses: ["REPLIED"] },
  { key: "all", label: "All", statuses: ["NEW", "APPROVED", "REPLIED"] },
];

export default async function UrgentPage({ searchParams }: PageProps<"/admin/urgent">) {
  await connection(); // always render at request time
  const sp = await searchParams;
  const tab = TABS.find((t) => t.key === first(sp.tab)) ?? TABS[0];
  const q = first(sp.q).trim().slice(0, 100);
  const [requests, counts] = await Promise.all([
    prisma.urgentRequest.findMany({
      where: { status: { in: tab.statuses }, ...(q ? { email: { contains: q.toLowerCase(), mode: "insensitive" as const } } : {}) },
      orderBy: { createdAt: tab.key === "new" ? "asc" : "desc" },
      take: 200,
    }),
    prisma.urgentRequest.groupBy({ by: ["status"], _count: true, where: { status: { not: "UNVERIFIED" } } }),
  ]);
  const count = (s: UrgentStatus[]) => counts.filter((c) => s.includes(c.status)).reduce((n, c) => n + c._count, 0);

  return (
    <div className="max-w-4xl">
      <PageTitle>Urgent requests</PageTitle>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex rounded-lg bg-surface p-1 ring-1 ring-slate-200">
          {TABS.map((t) => (
            <Link key={t.key} href={`/admin/urgent?tab=${t.key}`} className={`rounded-md px-3 py-1.5 text-sm ${t.key === tab.key ? "bg-calm-700 text-white" : "text-slate-600"}`}>
              {t.label} <span className="opacity-70">({count(t.statuses)})</span>
            </Link>
          ))}
        </div>
        <form action="/admin/urgent" className="flex gap-2">
          <input type="hidden" name="tab" value={tab.key} />
          <input name="q" defaultValue={q} placeholder="Search email" className={smallInput} />
          <button className={ghostBtn}>Search</button>
        </form>
      </div>

      {requests.length === 0 ? (
        <Panel><p className="text-sm text-slate-500">No requests here.</p></Panel>
      ) : (
        <div className="space-y-4">
          {requests.map((r) => (
            <Panel key={r.id} className={r.status === "NEW" ? "ring-2 ring-rose-200" : ""}>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <StatusBadge status={r.status} />
                  <span className="break-all text-sm font-medium">{r.email}</span>
                </div>
                <span className="text-xs text-slate-500">
                  {formatDateTime(r.createdAt, "en")} · {r.lang === "bn" ? "Bangla" : "English"}
                  {r.repliedAt && ` · replied ${formatDateTime(r.repliedAt, "en")}`}
                </span>
              </div>
              <p className="mb-4 whitespace-pre-wrap rounded-xl bg-sand-100 p-4 text-slate-800">{r.reason}</p>

              <div className="flex flex-wrap items-start gap-2">
                {r.status === "NEW" && (
                  <ActionForm action={approveUrgentAction} className="flex items-center gap-2">
                    <input type="hidden" name="id" value={r.id} />
                    <label className="flex items-center gap-1.5 text-xs text-slate-600">
                      <input type="checkbox" name="notify" defaultChecked className="accent-calm-700" /> email them
                    </label>
                    <Submit className={smallBtn}>Approve</Submit>
                  </ActionForm>
                )}
                <details className="flex-1 basis-full">
                  <summary className={`${ghostBtn} cursor-pointer list-none`}>Reply by email</summary>
                  <ActionForm action={replyUrgentAction} className="mt-3 space-y-2" resetOnSuccess>
                    <input type="hidden" name="id" value={r.id} />
                    <textarea
                      name="message"
                      rows={5}
                      maxLength={5000}
                      required
                      className={smallInput}
                      placeholder={r.lang === "bn" ? "বাংলায় উত্তর লিখুন…" : "Write your reply…"}
                    />
                    <p className="text-xs text-slate-500">Sent from the platform email. The reply text is not stored here.</p>
                    <Submit className={smallBtn}>Send reply</Submit>
                  </ActionForm>
                </details>
                <ActionForm action={deleteUrgentAction} confirm="Delete this request and its message permanently?">
                  <input type="hidden" name="id" value={r.id} />
                  <Submit className={dangerBtn}>Delete</Submit>
                </ActionForm>
              </div>
            </Panel>
          ))}
        </div>
      )}
    </div>
  );
}
