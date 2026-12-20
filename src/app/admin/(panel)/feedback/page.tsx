import { connection } from "next/server";
import Link from "next/link";
import type { FeedbackStatus } from "@prisma/client";
import { approveFeedbackAction, deleteFeedbackAction, rejectFeedbackAction } from "@/app/admin/feedback-actions";
import ActionForm, { Submit } from "@/components/admin/ActionForm";
import { dangerBtn, ghostBtn, PageTitle, Panel, smallBtn } from "@/components/admin/ui";
import { first } from "@/lib/admin-data";
import { prisma } from "@/lib/db";
import { formatDateTime } from "@/lib/time";

export const instant = false;

const TABS: { key: string; label: string; status: FeedbackStatus }[] = [
  { key: "pending", label: "Waiting", status: "PENDING" },
  { key: "approved", label: "On the website", status: "APPROVED" },
  { key: "rejected", label: "Hidden", status: "REJECTED" },
];

export default async function FeedbackAdminPage({ searchParams }: PageProps<"/admin/feedback">) {
  await connection(); // always render at request time
  const sp = await searchParams;
  const tab = TABS.find((t) => t.key === first(sp.tab)) ?? TABS[0];
  const [notes, counts] = await Promise.all([
    prisma.feedback.findMany({ where: { status: tab.status }, orderBy: { createdAt: tab.status === "PENDING" ? "asc" : "desc" }, take: 200 }),
    prisma.feedback.groupBy({ by: ["status"], _count: true }),
  ]);
  const count = (s: FeedbackStatus) => counts.find((c) => c.status === s)?._count ?? 0;

  return (
    <div className="max-w-4xl">
      <PageTitle>Feedback</PageTitle>
      <p className="mb-4 max-w-2xl text-sm text-slate-600">
        After a session, people get an email with a one-time link to leave an anonymous note. Nothing appears on the website
        until you approve it. The home page shows the six newest approved notes.
      </p>
      <div className="mb-4 flex w-fit rounded-lg bg-surface p-1 ring-1 ring-slate-200">
        {TABS.map((t) => (
          <Link key={t.key} href={`/admin/feedback?tab=${t.key}`} className={`rounded-md px-3 py-1.5 text-sm ${t.key === tab.key ? "bg-calm-700 text-white" : "text-slate-600"}`}>
            {t.label} <span className="opacity-70">({count(t.status)})</span>
          </Link>
        ))}
      </div>

      {notes.length === 0 ? (
        <Panel><p className="text-sm text-slate-500">No notes here.</p></Panel>
      ) : (
        <div className="space-y-3">
          {notes.map((n) => (
            <Panel key={n.id} className={n.status === "PENDING" ? "ring-2 ring-calm-200" : ""}>
              <div className="mb-2 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span>{formatDateTime(n.createdAt, "en")}</span>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 uppercase">{n.lang}</span>
                {n.sample && <span className="rounded-full bg-amber-100 px-2 py-0.5 font-medium text-amber-800">Sample note</span>}
              </div>
              <p className="whitespace-pre-wrap break-words text-slate-800">{n.body}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {n.status !== "APPROVED" && (
                  <ActionForm action={approveFeedbackAction}>
                    <input type="hidden" name="id" value={n.id} />
                    <Submit className={smallBtn}>Approve</Submit>
                  </ActionForm>
                )}
                {n.status !== "REJECTED" && (
                  <ActionForm action={rejectFeedbackAction}>
                    <input type="hidden" name="id" value={n.id} />
                    <Submit className={ghostBtn}>{n.status === "APPROVED" ? "Hide from website" : "Reject"}</Submit>
                  </ActionForm>
                )}
                <ActionForm action={deleteFeedbackAction} confirm="Delete this note for good?">
                  <input type="hidden" name="id" value={n.id} />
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
