import "server-only";
import { Prisma, type Appointment } from "@prisma/client";
import { z } from "zod";
import { prisma } from "./db";
import { codeMatches, hashCode, MAX_CODE_ATTEMPTS, MAX_CODE_SENDS, newCode, RESEND_COOLDOWN_MS } from "./codes";
import { emails, sendMail } from "./email";
import { env } from "./env";
import type { ErrorCode, Lang } from "./i18n";
import { buildIcs } from "./ics";
import { getContent, getSettings } from "./settings";
import { DAY_MS } from "./time";

export type Fail = { ok: false; error: ErrorCode; n?: number };

const emailSchema = z.string().trim().toLowerCase().max(254).email();

export function normalizeEmail(value: unknown): string | null {
  const parsed = emailSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
}

/** Statuses that occupy a slot. An expired PENDING hold no longer counts. */
const occupying = (now: Date): Prisma.AppointmentWhereInput => ({
  OR: [{ status: "CONFIRMED" }, { status: "PENDING", holdExpiresAt: { gt: now } }],
});

/** Releases holds whose time ran out. Runs lazily inside other operations, so no timer is needed. */
async function expireStaleHolds(tx: Prisma.TransactionClient, now: Date) {
  await tx.appointment.updateMany({
    where: { status: "PENDING", holdExpiresAt: { lte: now } },
    data: { status: "EXPIRED", codeHash: null },
  });
}

// ---------------------------------------------------------------- public: slots

export async function listOpenSlots() {
  const s = await getSettings();
  const now = new Date();
  return prisma.slot.findMany({
    where: {
      enabled: true,
      startsAt: {
        gte: new Date(now.getTime() + s.minNoticeMinutes * 60_000),
        lte: new Date(now.getTime() + s.bookingWindowDays * DAY_MS),
      },
      appointments: { none: occupying(now) },
    },
    orderBy: { startsAt: "asc" },
    select: { id: true, startsAt: true, durationMin: true },
  });
}

// ---------------------------------------------------------------- public: hold a slot

export async function holdSlot(input: { slotId: string; email: string; lang: Lang }) {
  const settings = await getSettings();
  const { slotId, email, lang } = input;

  let result: { ok: true; appt: Appointment; code: string } | Fail;
  try {
    result = await prisma.$transaction(async (tx): Promise<{ ok: true; appt: Appointment; code: string } | Fail> => {
      // Serialise all work for the same email, so one email can never hold two slots.
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${"email:" + email}))`;
      const now = new Date();
      await expireStaleHolds(tx, now);

      const upcoming = await tx.appointment.findFirst({
        where: { email, status: "CONFIRMED", startsAt: { gt: now } },
        select: { id: true },
      });
      if (upcoming) return { ok: false, error: "already_booked" } satisfies Fail;

      // Release this email's unfinished hold, e.g. after the visitor pressed "Change".
      await tx.appointment.updateMany({
        where: { email, status: "PENDING" },
        data: { status: "EXPIRED", codeHash: null },
      });

      // Lock the slot row: concurrent requests for the same slot wait here, one at a time.
      const [slot] = await tx.$queryRaw<{ id: string; startsAt: Date; durationMin: number; enabled: boolean }[]>`
        SELECT "id", "startsAt", "durationMin", "enabled" FROM "Slot" WHERE "id" = ${slotId} FOR UPDATE`;
      if (!slot || !slot.enabled || slot.startsAt.getTime() < now.getTime() + settings.minNoticeMinutes * 60_000) {
        return { ok: false, error: "slot_unavailable" } satisfies Fail;
      }
      const taken = await tx.appointment.findFirst({
        where: { slotId, status: { in: ["PENDING", "CONFIRMED"] } },
        select: { id: true },
      });
      if (taken) return { ok: false, error: "slot_taken" } satisfies Fail;

      const appt = await tx.appointment.create({
        data: {
          email,
          lang,
          slotId,
          startsAt: slot.startsAt,
          durationMin: slot.durationMin,
          holdExpiresAt: new Date(now.getTime() + settings.holdMinutes * 60_000),
          codeSends: 1,
          codeSentAt: now,
        },
      });
      const code = newCode();
      const withCode = await tx.appointment.update({
        where: { id: appt.id },
        data: { codeHash: hashCode("appt", appt.id, code) },
      });
      return { ok: true, appt: withCode, code };
    });
  } catch (e) {
    // The partial unique index is the last line of defence against double booking.
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      return { ok: false, error: "slot_taken" } satisfies Fail;
    }
    throw e;
  }
  if (!result.ok) return result;

  const { appt, code } = result;
  try {
    await sendMail({ to: email, ...emails.bookingCode(lang, code, appt, settings.holdMinutes) });
  } catch (e) {
    console.error("Failed to send booking code", e);
    await prisma.appointment.updateMany({
      where: { id: appt.id, status: "PENDING" },
      data: { status: "EXPIRED", codeHash: null },
    });
    return { ok: false, error: "email_failed" } satisfies Fail;
  }
  return {
    ok: true as const,
    appointmentId: appt.id,
    holdExpiresAt: appt.holdExpiresAt!.toISOString(),
    resendAt: new Date(Date.now() + RESEND_COOLDOWN_MS).toISOString(),
  };
}

// ---------------------------------------------------------------- public: confirm with the code

export async function verifyAppointment(id: string, code: string) {
  const settings = await getSettings();
  const outcome = await prisma.$transaction(async (tx): Promise<{ ok: true; appt: Appointment; alreadyConfirmed: boolean } | Fail> => {
    await tx.$queryRaw`SELECT "id" FROM "Appointment" WHERE "id" = ${id} FOR UPDATE`;
    const a = await tx.appointment.findUnique({ where: { id } });
    const now = new Date();
    const expire = () =>
      tx.appointment.update({ where: { id }, data: { status: "EXPIRED", codeHash: null } });

    if (!a) return { ok: false, error: "not_found" } satisfies Fail;
    if (a.status === "CONFIRMED") return { ok: true, appt: a, alreadyConfirmed: true };
    if (a.status !== "PENDING" || !a.holdExpiresAt || a.holdExpiresAt <= now) {
      if (a.status === "PENDING") await expire();
      return { ok: false, error: "expired" } satisfies Fail;
    }
    if (!codeMatches("appt", id, code, a.codeHash)) {
      const attempts = a.codeAttempts + 1;
      if (attempts >= MAX_CODE_ATTEMPTS) {
        await expire();
        return { ok: false, error: "too_many" } satisfies Fail;
      }
      await tx.appointment.update({ where: { id }, data: { codeAttempts: attempts } });
      return { ok: false, error: "wrong_code", n: MAX_CODE_ATTEMPTS - attempts } satisfies Fail;
    }
    const confirmed = await tx.appointment.update({
      where: { id },
      data: {
        status: "CONFIRMED",
        verified: true,
        verifiedAt: now,
        codeHash: null,
        holdExpiresAt: null,
        meetingLink: a.meetingLink ?? (settings.defaultMeetingLink || null),
      },
    });
    return { ok: true, appt: confirmed, alreadyConfirmed: false };
  });
  if (!outcome.ok) return outcome;

  const { appt, alreadyConfirmed } = outcome;
  if (!alreadyConfirmed) {
    await sendConfirmation(appt).catch((e) => console.error("Failed to send confirmation", e));
    if (settings.notifyAdminOnBooking && env.smtpUser) {
      await sendMail({ to: env.smtpUser, ...emails.adminNewBooking(appt, `${env.appUrl}/admin`) }).catch((e) =>
        console.error("Failed to notify admin", e),
      );
    }
  }
  return {
    ok: true as const,
    startsAt: appt.startsAt.toISOString(),
    durationMin: appt.durationMin,
    hasLink: Boolean(appt.meetingLink),
  };
}

export async function resendAppointmentCode(id: string) {
  const settings = await getSettings();
  const outcome = await prisma.$transaction(async (tx): Promise<{ ok: true; appt: Appointment; code: string } | Fail> => {
    await tx.$queryRaw`SELECT "id" FROM "Appointment" WHERE "id" = ${id} FOR UPDATE`;
    const a = await tx.appointment.findUnique({ where: { id } });
    const now = new Date();
    if (!a) return { ok: false, error: "not_found" } satisfies Fail;
    if (a.status !== "PENDING" || !a.holdExpiresAt || a.holdExpiresAt <= now) {
      return { ok: false, error: "expired" } satisfies Fail;
    }
    if (a.codeSends >= MAX_CODE_SENDS) return { ok: false, error: "resend_limit" } satisfies Fail;
    if (a.codeSentAt && now.getTime() - a.codeSentAt.getTime() < RESEND_COOLDOWN_MS) {
      return { ok: false, error: "resend_wait" } satisfies Fail;
    }
    const code = newCode();
    const updated = await tx.appointment.update({
      where: { id },
      data: { codeHash: hashCode("appt", id, code), codeSends: a.codeSends + 1, codeSentAt: now, codeAttempts: 0 },
    });
    return { ok: true, appt: updated, code };
  });
  if (!outcome.ok) return outcome;
  try {
    const { appt, code } = outcome;
    await sendMail({ to: appt.email, ...emails.bookingCode(appt.lang as Lang, code, appt, settings.holdMinutes) });
  } catch (e) {
    console.error("Failed to resend booking code", e);
    return { ok: false, error: "email_failed" } satisfies Fail;
  }
  return { ok: true as const, resendAt: new Date(Date.now() + RESEND_COOLDOWN_MS).toISOString() };
}

// ---------------------------------------------------------------- emails used by public and admin flows

function calendarFile(appt: Appointment, lang: Lang, cancelled = false) {
  return buildIcs({
    uid: appt.id,
    start: appt.startsAt,
    durationMin: appt.durationMin,
    title: lang === "bn" ? "Whisper-Me কাউন্সেলিং সেশন" : "Whisper-Me counseling session",
    description: appt.meetingLink ?? "",
    url: appt.meetingLink,
    cancelled,
  });
}

export async function sendConfirmation(appt: Appointment) {
  const lang = appt.lang as Lang;
  const content = await getContent(lang);
  await sendMail({
    to: appt.email,
    ...emails.confirmed(lang, appt, appt.meetingLink, content.joinTips, content.cancellationNote),
    ics: calendarFile(appt, lang),
  });
  await prisma.appointment.update({ where: { id: appt.id }, data: { confirmationSentAt: new Date() } });
}

export async function sendMeetingLink(appt: Appointment) {
  if (!appt.meetingLink) return;
  const lang = appt.lang as Lang;
  const content = await getContent(lang);
  await sendMail({
    to: appt.email,
    ...emails.meetingLink(lang, appt, appt.meetingLink, content.joinTips),
    ics: calendarFile(appt, lang),
  });
}

export async function sendRescheduled(appt: Appointment) {
  const lang = appt.lang as Lang;
  await sendMail({ to: appt.email, ...emails.rescheduled(lang, appt, appt.meetingLink), ics: calendarFile(appt, lang) });
}

export async function sendCancelled(appt: Appointment, note: string) {
  const lang = appt.lang as Lang;
  await sendMail({ to: appt.email, ...emails.cancelled(lang, appt, note), ics: calendarFile(appt, lang, true) });
}

export async function sendReminder(appt: Appointment) {
  const lang = appt.lang as Lang;
  const content = await getContent(lang);
  await sendMail({ to: appt.email, ...emails.reminder(lang, appt, appt.meetingLink, content.joinTips) });
}
