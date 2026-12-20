"use server";

// Public entry points. Every call is treated as untrusted: inputs are validated,
// and each action is rate-limited per (hashed) IP address and email.

import { holdSlot, listOpenSlots, normalizeEmail, resendAppointmentCode, verifyAppointment, type Fail } from "@/lib/booking";
import { isLang, type Lang } from "@/lib/i18n";
import { allowEmail, allowIp } from "@/lib/rate-limit";
import { submitFeedback } from "@/lib/feedback";
import { createUrgent, reasonSchema, resendUrgentCode, verifyUrgent } from "@/lib/urgent";

const HOUR = 3600;
const limited: Fail = { ok: false, error: "rate_limited" };
const str = (v: unknown, max = 100) => (typeof v === "string" && v.length <= max ? v : "");
const lang = (v: unknown): Lang => (isLang(v) ? v : "bn");

export async function fetchSlotsAction() {
  if (!(await allowIp("slots", 120, 600))) return [];
  const slots = await listOpenSlots();
  return slots.map((s) => ({ id: s.id, startsAt: s.startsAt.toISOString(), durationMin: s.durationMin }));
}

export async function holdSlotAction(input: { slotId: unknown; email: unknown; lang: unknown; website?: unknown }) {
  if (str(input.website)) return { ok: false, error: "generic" } satisfies Fail; // hidden field filled in: a bot
  const email = normalizeEmail(input.email);
  if (!email) return { ok: false, error: "invalid_email" } satisfies Fail;
  const slotId = str(input.slotId, 40);
  if (!slotId) return { ok: false, error: "slot_unavailable" } satisfies Fail;
  if (!(await allowIp("hold", 10, HOUR)) || !(await allowEmail("hold", email, 5, HOUR))) return limited;
  return holdSlot({ slotId, email, lang: lang(input.lang) });
}

export async function verifyCodeAction(input: { id: unknown; code: unknown }) {
  if (!(await allowIp("verify", 30, HOUR))) return limited;
  return verifyAppointment(str(input.id, 40), str(input.code, 6).trim());
}

export async function resendCodeAction(input: { id: unknown }) {
  if (!(await allowIp("resend", 10, HOUR))) return limited;
  return resendAppointmentCode(str(input.id, 40));
}

export async function urgentAction(input: { email: unknown; reason: unknown; lang: unknown; website?: unknown }) {
  if (str(input.website)) return { ok: false, error: "generic" } satisfies Fail;
  const email = normalizeEmail(input.email);
  if (!email) return { ok: false, error: "invalid_email" } satisfies Fail;
  const reason = reasonSchema.safeParse(input.reason);
  if (!reason.success) return { ok: false, error: "invalid_reason" } satisfies Fail;
  if (!(await allowIp("urgent", 5, HOUR)) || !(await allowEmail("urgent", email, 3, HOUR))) return limited;
  return createUrgent({ email, reason: reason.data, lang: lang(input.lang) });
}

export async function verifyUrgentAction(input: { id: unknown; code: unknown }) {
  if (!(await allowIp("verify", 30, HOUR))) return limited;
  return verifyUrgent(str(input.id, 40), str(input.code, 6).trim());
}

export async function resendUrgentAction(input: { id: unknown }) {
  if (!(await allowIp("resend", 10, HOUR))) return limited;
  return resendUrgentCode(str(input.id, 40));
}

export async function submitFeedbackAction(input: { appointmentId: unknown; token: unknown; body: unknown; lang: unknown }) {
  if (!(await allowIp("feedback", 10, HOUR))) return { ok: false as const, error: "rate_limited" as const };
  return submitFeedback({
    appointmentId: str(input.appointmentId, 40),
    token: str(input.token, 64),
    body: str(input.body, 2000),
    lang: lang(input.lang),
  });
}
