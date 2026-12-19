import { connection } from "next/server";
import Link from "next/link";
import { endAllChatsAction, saveChatSettingsAction } from "@/app/admin/chat-actions";
import ActionForm, { Submit } from "@/components/admin/ActionForm";
import { dangerBtn, Field, PageTitle, Panel, smallBtn, smallInput } from "@/components/admin/ui";
import { isOpenNow, onlineCounts } from "@/lib/chat";
import { DEFAULT_BLOCKED_WORDS } from "@/lib/chat-filter";
import { prisma } from "@/lib/db";
import { getChatSettings } from "@/lib/settings";

export const instant = false;

export default async function ChatOverviewPage() {
  await connection(); // always render at request time
  const now = new Date();
  const [settings, counts, rooms, newReports, blocks] = await Promise.all([
    getChatSettings(),
    onlineCounts(now),
    prisma.chatRoom.count(),
    prisma.chatReport.count({ where: { status: "NEW" } }),
    prisma.chatBlock.count({ where: { until: { gt: now } } }),
  ]);
  const open = isOpenNow(settings, now);

  const stats = [
    { label: "On the chat page", value: counts.online },
    { label: "Waiting for a match", value: counts.waiting },
    { label: "Chats in progress", value: rooms },
    { label: "New reports", value: newReports, href: "/admin/chat/reports", alert: newReports > 0 },
    { label: "Active blocks", value: blocks, href: "/admin/chat/blocks" },
  ];

  return (
    <div className="max-w-5xl">
      <PageTitle
        actions={
          <span className={`rounded-full px-3 py-1 text-sm font-medium ${open ? "bg-calm-100 text-calm-800" : "bg-slate-200 text-slate-600"}`}>
            {open ? "Open now" : settings.enabled ? "Closed (outside hours)" : "Turned off"}
          </span>
        }
      >
        Stranger chat
      </PageTitle>
      <p className="-mt-3 mb-6 text-sm text-slate-500">
        Anonymous one-to-one chat between visitors. Messages are deleted when a chat ends; only reported chats are kept, for {settings.reportKeepDays} days.
      </p>

      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-5">
        {stats.map((s) => {
          const body = (
            <>
              <p className="text-2xl font-bold tabular-nums text-calm-900">{s.value}</p>
              <p className="text-xs text-slate-500">{s.label}</p>
            </>
          );
          const cls = `rounded-2xl p-4 shadow-sm ring-1 ${s.alert ? "bg-rose-50 ring-rose-200" : "bg-surface ring-slate-200/70"}`;
          return s.href ? (
            <Link key={s.label} href={s.href} className={`${cls} hover:bg-calm-50`}>{body}</Link>
          ) : (
            <div key={s.label} className={cls}>{body}</div>
          );
        })}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel title="Settings" className="lg:col-span-2">
          <ActionForm action={saveChatSettingsAction} className="space-y-4">
            <label className="flex items-center gap-3 rounded-xl bg-sand-100 p-3 text-sm font-medium">
              <input type="checkbox" name="enabled" defaultChecked={settings.enabled} className="h-4 w-4 accent-calm-700" />
              Stranger chat is turned on
            </label>
            <div className="rounded-xl ring-1 ring-slate-200 p-3">
              <label className="flex items-center gap-3 text-sm">
                <input type="checkbox" name="limitHours" defaultChecked={settings.limitHours} className="h-4 w-4 accent-calm-700" />
                Only open during these hours (Bangladesh time)
              </label>
              <div className="mt-3 grid grid-cols-2 gap-3">
                <Field label="Opens"><input type="time" name="openFrom" defaultValue={settings.openFrom} className={smallInput} required /></Field>
                <Field label="Closes"><input type="time" name="openTo" defaultValue={settings.openTo} className={smallInput} required /></Field>
              </div>
              <p className="mt-2 text-xs text-slate-500">A closing time earlier than the opening time means open past midnight.</p>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="Reports before auto-block">
                <input type="number" name="autoBlockReports" min={1} max={20} defaultValue={settings.autoBlockReports} className={smallInput} required />
              </Field>
              <Field label="Auto-block length (hours)">
                <input type="number" name="autoBlockHours" min={1} max={720} defaultValue={settings.autoBlockHours} className={smallInput} required />
              </Field>
              <Field label="Keep reports (days)">
                <input type="number" name="reportKeepDays" min={1} max={30} defaultValue={settings.reportKeepDays} className={smallInput} required />
              </Field>
            </div>
            <p className="-mt-2 text-xs text-slate-500">Auto-block counts reports from different people within 24 hours, and blocks that browser only (not the network).</p>
            <Field label="Extra blocked words (one per line or comma-separated)">
              <textarea name="blockedWords" rows={4} defaultValue={settings.blockedWords.join("\n")} className={smallInput} />
            </Field>
            <details className="text-xs text-slate-500">
              <summary className="cursor-pointer">Built-in blocked words ({DEFAULT_BLOCKED_WORDS.length})</summary>
              <p className="mt-2 leading-relaxed">{DEFAULT_BLOCKED_WORDS.join(", ")}</p>
            </details>
            <Submit className={smallBtn}>Save chat settings</Submit>
          </ActionForm>
        </Panel>

        <div className="space-y-4">
          <Panel title="Emergency stop">
            <p className="mb-3 text-sm text-slate-600">Ends every chat in progress and deletes its messages. Chat stays on unless you turn it off in Settings.</p>
            <ActionForm action={endAllChatsAction} confirm="End every chat in progress now?">
              <Submit className={dangerBtn}>End all chats now</Submit>
            </ActionForm>
          </Panel>
          <Panel title="What is filtered">
            <ul className="list-disc space-y-1 pl-5 text-sm text-slate-600">
              <li>Phone numbers, also written in words or Bangla digits</li>
              <li>Emails, links, @handles and social account IDs</li>
              <li>Abusive words (built-in list plus yours)</li>
              <li>Self-harm phrases are delivered, but both people see 999 and the urgent request link</li>
            </ul>
            <p className="mt-3 text-xs text-slate-500">No filter catches everything. Reports cover what slips through.</p>
          </Panel>
        </div>
      </div>
    </div>
  );
}
