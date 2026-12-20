"use server";

// Admin actions for anonymous feedback. Each one checks the admin session itself.

import { refresh } from "next/cache";
import type { ActionState } from "@/app/admin/actions";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";

const id = (fd: FormData) => String(fd.get("id") ?? "");

async function setStatus(fd: FormData, status: "APPROVED" | "REJECTED" | "PENDING", message: string): Promise<ActionState> {
  await requireAdmin();
  const res = await prisma.feedback.updateMany({ where: { id: id(fd) }, data: { status, reviewedAt: status === "PENDING" ? null : new Date() } });
  refresh();
  return res.count ? { ok: true, message } : { ok: false, message: "This note no longer exists." };
}

export async function approveFeedbackAction(_: ActionState, fd: FormData) {
  return setStatus(fd, "APPROVED", "Approved. It now shows on the website.");
}

export async function rejectFeedbackAction(_: ActionState, fd: FormData) {
  return setStatus(fd, "REJECTED", "Hidden. It will not show on the website.");
}

export async function deleteFeedbackAction(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  await prisma.feedback.deleteMany({ where: { id: id(fd) } });
  refresh();
  return { ok: true, message: "Note deleted." };
}
