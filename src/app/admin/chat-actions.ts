"use server";

// Admin actions for stranger chat. Kept apart from the scheduling actions in actions.ts.
// Each one checks the admin session itself.

import { refresh } from "next/cache";
import type { ActionState } from "@/app/admin/actions";
import { requireAdmin } from "@/lib/auth";
import { endAllChats } from "@/lib/chat";
import { prisma } from "@/lib/db";
import { getChatSettings, saveChatSettings } from "@/lib/settings";
import { isValidTime } from "@/lib/time";

const ok = (message: string): ActionState => ({ ok: true, message });
const fail = (message: string): ActionState => ({ ok: false, message });
const text = (fd: FormData, name: string) => String(fd.get(name) ?? "").trim();
const int = (fd: FormData, name: string) => Number(fd.get(name));

const BLOCK_HOURS: Record<string, number> = { "24h": 24, "7d": 24 * 7, "30d": 24 * 30, forever: 24 * 365 * 10 };

export async function saveChatSettingsAction(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const current = await getChatSettings();
  const next = {
    ...current,
    enabled: fd.get("enabled") === "on",
    limitHours: fd.get("limitHours") === "on",
    openFrom: text(fd, "openFrom"),
    openTo: text(fd, "openTo"),
    autoBlockReports: int(fd, "autoBlockReports"),
    autoBlockHours: int(fd, "autoBlockHours"),
    reportKeepDays: int(fd, "reportKeepDays"),
    blockedWords: [...new Set(text(fd, "blockedWords").split(/[\n,]+/).map((w) => w.trim()).filter(Boolean))].slice(0, 500),
  };
  if (!isValidTime(next.openFrom) || !isValidTime(next.openTo) || next.openFrom === next.openTo) return fail("Choose two different opening times.");
  if (!Number.isInteger(next.autoBlockReports) || next.autoBlockReports < 1 || next.autoBlockReports > 20) return fail("Reports before auto-block must be 1–20.");
  if (!Number.isInteger(next.autoBlockHours) || next.autoBlockHours < 1 || next.autoBlockHours > 24 * 30) return fail("Auto-block length must be 1–720 hours.");
  if (!Number.isInteger(next.reportKeepDays) || next.reportKeepDays < 1 || next.reportKeepDays > 30) return fail("Keep reports for 1–30 days.");

  await saveChatSettings(next);
  // Turning chat off ends the chats in progress too.
  const ended = current.enabled && !next.enabled ? await endAllChats() : 0;
  refresh();
  return ok(ended ? `Saved. Chat is off and ${ended} chat(s) were ended.` : "Chat settings saved.");
}

export async function endAllChatsAction(): Promise<ActionState> {
  await requireAdmin();
  const n = await endAllChats();
  refresh();
  return ok(`${n} chat(s) ended. Their messages are deleted.`);
}

/** Blocks the reported browser, and optionally its network. Marks the report as actioned. */
export async function blockFromReportAction(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const report = await prisma.chatReport.findUnique({ where: { id: text(fd, "id") } });
  if (!report) return fail("This report no longer exists.");
  const hours = BLOCK_HOURS[text(fd, "length")];
  if (!hours) return fail("Choose how long to block.");
  const withNetwork = fd.get("network") === "on" && report.reportedIp;

  await prisma.$transaction([
    prisma.chatBlock.create({
      data: {
        clientId: report.reportedId,
        ipHash: withNetwork ? report.reportedIp : null,
        reason: `Admin, after a report (${report.reason})`,
        reportId: report.id,
        until: new Date(Date.now() + hours * 3600_000),
      },
    }),
    prisma.chatReport.updateMany({ where: { reportedId: report.reportedId, status: "NEW" }, data: { status: "ACTIONED" } }),
  ]);
  // End any chat they are in right now.
  const presence = await prisma.chatPresence.findUnique({ where: { clientId: report.reportedId } });
  if (presence?.roomId) await prisma.chatRoom.deleteMany({ where: { id: presence.roomId } });
  refresh();
  return ok(withNetwork ? "Blocked this browser and its network." : "Blocked this browser.");
}

export async function reviewReportAction(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  await prisma.chatReport.updateMany({ where: { id: text(fd, "id") }, data: { status: "REVIEWED" } });
  refresh();
  return ok("Marked as reviewed.");
}

export async function deleteReportAction(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  await prisma.chatReport.deleteMany({ where: { id: text(fd, "id") } });
  refresh();
  return ok("Report deleted.");
}

export async function unblockAction(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  await prisma.chatBlock.deleteMany({ where: { id: text(fd, "id") } });
  refresh();
  return ok("Unblocked.");
}
