import { connection } from "next/server";
import Link from "next/link";
import { unblockAction } from "@/app/admin/chat-actions";
import ActionForm, { Submit } from "@/components/admin/ActionForm";
import { ghostBtn, PageTitle, Panel } from "@/components/admin/ui";
import { prisma } from "@/lib/db";
import { formatDateTime } from "@/lib/time";

export const instant = false;

export default async function ChatBlocksPage() {
  await connection(); // always render at request time
  const blocks = await prisma.chatBlock.findMany({ where: { until: { gt: new Date() } }, orderBy: { createdAt: "desc" }, take: 200 });

  return (
    <div className="max-w-4xl">
      <PageTitle>Chat blocks</PageTitle>
      <p className="-mt-3 mb-6 text-sm text-slate-500">
        People blocked from stranger chat. Blocks come from repeated reports (automatic) or from you on the{" "}
        <Link href="/admin/chat/reports" className="text-calm-700 hover:underline">reports page</Link>. Expired blocks are removed automatically.
      </p>
      {blocks.length === 0 ? (
        <Panel><p className="text-sm text-slate-500">Nobody is blocked.</p></Panel>
      ) : (
        <div className="overflow-x-auto rounded-2xl bg-surface shadow-sm ring-1 ring-slate-200/70">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 text-xs text-slate-500">
              <tr>
                <th className="px-4 py-3 font-medium">Visitor</th>
                <th className="px-4 py-3 font-medium">Reason</th>
                <th className="px-4 py-3 font-medium">Blocked until</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {blocks.map((b) => (
                <tr key={b.id}>
                  <td className="px-4 py-3">
                    {b.clientId && <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">#{b.clientId.slice(0, 8)}</code>}
                    {b.ipHash && <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-800">+ network</span>}
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    {b.reason} {b.auto && <span className="ml-1 rounded-full bg-slate-200 px-2 py-0.5 text-xs text-slate-600">auto</span>}
                  </td>
                  <td className="px-4 py-3 text-slate-600">{b.until.getFullYear() - new Date().getFullYear() > 5 ? "Permanently" : formatDateTime(b.until, "en")}</td>
                  <td className="px-4 py-3 text-right">
                    <ActionForm action={unblockAction} confirm="Remove this block?">
                      <input type="hidden" name="id" value={b.id} />
                      <Submit className={ghostBtn}>Unblock</Submit>
                    </ActionForm>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
