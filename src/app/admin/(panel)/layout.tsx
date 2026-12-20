import { connection } from "next/server";
import Link from "next/link";
import { logoutAction } from "@/app/admin/actions";
import AdminNav from "@/components/admin/AdminNav";
import Toaster from "@/components/admin/Toaster";
import Brand from "@/components/Brand";
import { ThemeToggle } from "@/components/Theme";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";

// Every admin page checks the session on each request.
export const instant = false;

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  await connection(); // always render at request time
  await requireAdmin();
  const [urgentCount, chatReportCount, feedbackCount] = await Promise.all([
    prisma.urgentRequest.count({ where: { status: "NEW" } }),
    prisma.chatReport.count({ where: { status: "NEW" } }),
    prisma.feedback.count({ where: { status: "PENDING" } }),
  ]);

  return (
    <div className="mx-auto flex min-h-screen max-w-7xl flex-col gap-6 p-4 md:flex-row md:p-6">
      <aside className="md:w-56 md:shrink-0">
        <div className="sticky top-6 space-y-4">
          <div className="flex items-center justify-between gap-2 px-2">
            <Brand href="/admin" tagline="Admin" />
            <ThemeToggle label="Light or dark theme" />
          </div>
          <AdminNav urgentCount={urgentCount} chatReportCount={chatReportCount} feedbackCount={feedbackCount} />
          <div className="flex items-center gap-2 border-t border-slate-200 pt-3 md:block">
            <Link href="/bn" className="block px-3 py-1 text-sm text-slate-500 hover:text-calm-700" target="_blank">
              View website ↗
            </Link>
            <form action={logoutAction}>
              <button className="px-3 py-1 text-sm text-slate-500 hover:text-rose-700">Sign out</button>
            </form>
          </div>
        </div>
      </aside>
      <main className="min-w-0 flex-1">{children}</main>
      <Toaster />
    </div>
  );
}
