import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { checkMessage } from "./chat-filter";
import { prisma } from "./db";
import { emails, sendMail } from "./email";
import { env } from "./env";
import type { Lang } from "./i18n";
import { getChatSettings } from "./settings";
import { DAY_MS } from "./time";

// Anonymous feedback after a session.
// Only people who had a session can write: after it ends they get an email with a signed
// link. What they write waits for the admin and is shown on the site only once approved.
// The note itself keeps no link to the appointment or the email address.

export const FEEDBACK_MIN = 10;
export const FEEDBACK_MAX = 400;
const LINK_VALID_DAYS = 30;
const INVITE_AFTER_MIN = 30; // wait a little after the session ends
const INVITE_WITHIN_DAYS = 3; // never invite for old sessions

const sign = (purpose: string, id: string) => createHmac("sha256", env.appSecret).update(`${purpose}:${id}`).digest("base64url");
const token = (appointmentId: string) => sign("feedback-link", appointmentId).slice(0, 32);
const sourceHash = (appointmentId: string) => sign("feedback-source", appointmentId);

export function feedbackUrl(appointmentId: string, lang: Lang): string {
  return `${env.appUrl}/${lang}/feedback?a=${encodeURIComponent(appointmentId)}&t=${token(appointmentId)}`;
}

export type FeedbackLinkState = "ok" | "invalid" | "used";

/** Checks a feedback link: the signature, a session that really took place, and no note yet. */
export async function checkFeedbackLink(appointmentId: string, given: string): Promise<FeedbackLinkState> {
  if (!appointmentId || appointmentId.length > 40 || !given) return "invalid";
  const a = Buffer.from(given);
  const b = Buffer.from(token(appointmentId));
  if (a.length !== b.length || !timingSafeEqual(a, b)) return "invalid";

  const appt = await prisma.appointment.findUnique({ where: { id: appointmentId }, select: { status: true, startsAt: true, durationMin: true } });
  const now = Date.now();
  if (!appt || !["CONFIRMED", "COMPLETED"].includes(appt.status)) return "invalid";
  const ended = appt.startsAt.getTime() + appt.durationMin * 60_000;
  if (ended > now || ended < now - LINK_VALID_DAYS * DAY_MS) return "invalid";

  const used = await prisma.feedback.findUnique({ where: { sourceHash: sourceHash(appointmentId) }, select: { id: true } });
  return used ? "used" : "ok";
}

export type FeedbackError = "invalid" | "used" | "short" | "long" | "contact" | "link" | "abuse";

export async function submitFeedback(input: { appointmentId: string; token: string; body: string; lang: Lang }): Promise<{ ok: true } | { ok: false; error: FeedbackError }> {
  const state = await checkFeedbackLink(input.appointmentId, input.token);
  if (state !== "ok") return { ok: false, error: state };

  const raw = input.body.trim();
  if (raw.length < FEEDBACK_MIN) return { ok: false, error: "short" };
  if (raw.length > FEEDBACK_MAX) return { ok: false, error: "long" };
  // The same filter as stranger chat: no phone numbers, emails, links, handles or abuse.
  const checked = checkMessage(raw, (await getChatSettings()).blockedWords);
  if (!checked.ok) return { ok: false, error: checked.reason === "empty" ? "short" : checked.reason };

  try {
    await prisma.feedback.create({ data: { body: checked.body, lang: input.lang, sourceHash: sourceHash(input.appointmentId) } });
  } catch {
    return { ok: false, error: "used" }; // two submits at once: the unique hash lets only one through
  }
  return { ok: true };
}

export async function approvedFeedback(take = 6) {
  return prisma.feedback.findMany({
    where: { status: "APPROVED" },
    orderBy: { createdAt: "desc" },
    take,
    select: { id: true, body: true, lang: true },
  });
}

/** Run by the cron job: invites people whose session ended recently. */
export async function sendFeedbackInvites(now = new Date()): Promise<number> {
  const candidates = await prisma.appointment.findMany({
    where: {
      status: { in: ["CONFIRMED", "COMPLETED"] },
      feedbackSentAt: null,
      startsAt: { gte: new Date(now.getTime() - INVITE_WITHIN_DAYS * DAY_MS), lte: now },
    },
    select: { id: true, email: true, lang: true, startsAt: true, durationMin: true },
  });
  let sent = 0;
  for (const appt of candidates) {
    if (appt.startsAt.getTime() + (appt.durationMin + INVITE_AFTER_MIN) * 60_000 > now.getTime()) continue;
    // Claim it first, so two overlapping runs never send the same invitation twice.
    const claimed = await prisma.appointment.updateMany({ where: { id: appt.id, feedbackSentAt: null }, data: { feedbackSentAt: now } });
    if (claimed.count === 0) continue;
    const lang = appt.lang as Lang;
    try {
      await sendMail({ to: appt.email, ...emails.feedbackInvite(lang, feedbackUrl(appt.id, lang)) });
      sent++;
    } catch (e) {
      console.error("Feedback invite failed", appt.id, e);
      await prisma.appointment.update({ where: { id: appt.id }, data: { feedbackSentAt: null } }); // retry next run
    }
  }
  return sent;
}
