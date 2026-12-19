"use server";

// Admin actions. Each one checks the admin session itself: the proxy is only a first filter.

import { Prisma, type Appointment } from "@prisma/client";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { changePassword, checkCredentials, endSession, requireAdmin, startSession } from "@/lib/auth";
import { sendCancelled, sendConfirmation, sendMeetingLink, sendRescheduled } from "@/lib/booking";
import { prisma } from "@/lib/db";
import { emails, sendMail } from "@/lib/email";
import { CONTENT_KEYS, LANGS, type Lang } from "@/lib/i18n";
import { allowIp } from "@/lib/rate-limit";
import { getSettings, getStoredContent, saveContent, saveSettings, type BookingSettings } from "@/lib/settings";
import { addDays, DAY_MS, dhakaParts, dhakaToUtc, isValidDate, isValidTime } from "@/lib/time";

export type ActionState = { ok: boolean; message: string } | null;

const ok = (message: string): ActionState => ({ ok: true, message });
const fail = (message: string): ActionState => ({ ok: false, message });
const text = (fd: FormData, name: string) => String(fd.get(name) ?? "").trim();
const num = (fd: FormData, name: string) => Number(fd.get(name));
const checked = (fd: FormData, name: string) => fd.get(name) === "on";

async function guard() {
  await requireAdmin();
}

// ---------------------------------------------------------------- session

export async function loginAction(_: ActionState, fd: FormData): Promise<ActionState> {
  if (!(await allowIp("admin-login", 10, 15 * 60))) return fail("Too many attempts. Wait 15 minutes and try again.");
  const valid = await checkCredentials(text(fd, "username"), String(fd.get("password") ?? ""));
  if (!valid) return fail("Wrong username or password.");
  await startSession();
  redirect("/admin");
}

export async function logoutAction() {
  await endSession();
  redirect("/admin/login");
}

// ---------------------------------------------------------------- slots

const MAX_SLOTS_PER_BATCH = 500;

/** Opens many slots at once: a date range, chosen weekdays, and a daily time window. */
export async function openSlotsAction(_: ActionState, fd: FormData): Promise<ActionState> {
  await guard();
  const from = text(fd, "from");
  const to = text(fd, "to") || from;
  const start = text(fd, "start");
  const end = text(fd, "end");
  const duration = num(fd, "duration");
  const gap = num(fd, "gap") || 0;
  const weekdays = fd.getAll("weekday").map(Number);

  if (!isValidDate(from) || !isValidDate(to) || to < from) return fail("Choose a valid date range.");
  if (!isValidTime(start) || !isValidTime(end) || end <= start) return fail("The end time must be after the start time.");
  if (!Number.isInteger(duration) || duration < 10 || duration > 240) return fail("Session length must be 10–240 minutes.");
  if (!Number.isInteger(gap) || gap < 0 || gap > 120) return fail("Break must be 0–120 minutes.");
  if (weekdays.length === 0) return fail("Choose at least one weekday.");

  const now = Date.now();
  const starts: Date[] = [];
  for (let day = from; day <= to; day = addDays(day, 1)) {
    if (!weekdays.includes(dhakaParts(dhakaToUtc(day)).weekday)) continue;
    const dayEnd = dhakaToUtc(day, end).getTime();
    for (let t = dhakaToUtc(day, start).getTime(); t + duration * 60_000 <= dayEnd; t += (duration + gap) * 60_000) {
      if (t > now) starts.push(new Date(t));
    }
    if (starts.length > MAX_SLOTS_PER_BATCH) return fail(`That would create more than ${MAX_SLOTS_PER_BATCH} slots. Choose a shorter range.`);
  }
  if (starts.length === 0) return fail("No future slots fit those settings.");

  const created = await prisma.slot.createMany({
    data: starts.map((startsAt) => ({ startsAt, durationMin: duration })),
    skipDuplicates: true,
  });
  refresh();
  const skipped = starts.length - created.count;
  return ok(`Opened ${created.count} slot(s).${skipped ? ` ${skipped} already existed.` : ""}`);
}

export async function addSlotAction(_: ActionState, fd: FormData): Promise<ActionState> {
  await guard();
  const date = text(fd, "date");
  const time = text(fd, "time");
  const duration = num(fd, "duration");
  if (!isValidDate(date) || !isValidTime(time)) return fail("Choose a valid date and time.");
  if (!Number.isInteger(duration) || duration < 10 || duration > 240) return fail("Session length must be 10–240 minutes.");
  const startsAt = dhakaToUtc(date, time);
  if (startsAt.getTime() <= Date.now()) return fail("That time is in the past.");
  try {
    await prisma.slot.create({ data: { startsAt, durationMin: duration } });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") return fail("A slot already exists at that time.");
    throw e;
  }
  refresh();
  return ok("Slot added.");
}

const activeAppointment = (slotId: string) =>
  prisma.appointment.findFirst({
    where: {
      slotId,
      OR: [{ status: "CONFIRMED" }, { status: "PENDING", holdExpiresAt: { gt: new Date() } }],
    },
    select: { id: true },
  });

export async function toggleSlotAction(_: ActionState, fd: FormData): Promise<ActionState> {
  await guard();
  const slot = await prisma.slot.findUnique({ where: { id: text(fd, "id") } });
  if (!slot) return fail("Slot not found.");
  await prisma.slot.update({ where: { id: slot.id }, data: { enabled: !slot.enabled } });
  refresh();
  return ok(slot.enabled ? "Slot closed." : "Slot opened.");
}

export async function editSlotAction(_: ActionState, fd: FormData): Promise<ActionState> {
  await guard();
  const id = text(fd, "id");
  const date = text(fd, "date");
  const time = text(fd, "time");
  const duration = num(fd, "duration");
  if (!isValidDate(date) || !isValidTime(time)) return fail("Choose a valid date and time.");
  if (!Number.isInteger(duration) || duration < 10 || duration > 240) return fail("Session length must be 10–240 minutes.");
  if (await activeAppointment(id)) return fail("This slot is booked. Use Reschedule on the appointment instead.");
  try {
    await prisma.slot.update({ where: { id }, data: { startsAt: dhakaToUtc(date, time), durationMin: duration } });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") return fail("A slot already exists at that time.");
    throw e;
  }
  refresh();
  return ok("Slot updated.");
}

export async function deleteSlotAction(_: ActionState, fd: FormData): Promise<ActionState> {
  await guard();
  const id = text(fd, "id");
  if (await activeAppointment(id)) return fail("This slot is booked. Cancel or reschedule the appointment first.");
  await prisma.slot.delete({ where: { id } }).catch(() => null);
  refresh();
  return ok("Slot deleted.");
}

/** Closes (or reopens, or deletes) every free slot in a period. Booked slots are never touched. */
export async function bulkSlotsAction(_: ActionState, fd: FormData): Promise<ActionState> {
  await guard();
  const from = text(fd, "from");
  const to = text(fd, "to") || from;
  const start = text(fd, "start") || "00:00";
  const end = text(fd, "end") || "23:59";
  const mode = text(fd, "mode");
  if (!isValidDate(from) || !isValidDate(to) || to < from) return fail("Choose a valid date range.");
  if (!isValidTime(start) || !isValidTime(end) || end <= start) return fail("The end time must be after the start time.");
  if (!["close", "open", "delete"].includes(mode)) return fail("Choose what to do.");

  const now = new Date();
  const ids: string[] = [];
  let booked = 0;
  const slots = await prisma.slot.findMany({
    where: { startsAt: { gte: dhakaToUtc(from), lt: dhakaToUtc(addDays(to, 1)) } },
    include: { appointments: { where: { OR: [{ status: "CONFIRMED" }, { status: "PENDING", holdExpiresAt: { gt: now } }] }, select: { id: true } } },
  });
  for (const s of slots) {
    const time = dhakaParts(s.startsAt).time;
    if (time < start || time >= end) continue;
    if (s.appointments.length) booked++;
    else ids.push(s.id);
  }
  const where = { id: { in: ids } };
  const count =
    mode === "delete"
      ? (await prisma.slot.deleteMany({ where })).count
      : (await prisma.slot.updateMany({ where, data: { enabled: mode === "open" } })).count;
  refresh();
  const verb = mode === "delete" ? "Deleted" : mode === "open" ? "Opened" : "Closed";
  return ok(`${verb} ${count} free slot(s).${booked ? ` ${booked} booked slot(s) were left unchanged.` : ""}`);
}

// ---------------------------------------------------------------- appointments

async function loadAppointment(fd: FormData) {
  return prisma.appointment.findUnique({ where: { id: text(fd, "id") } });
}

async function safeSend(task: () => Promise<unknown>): Promise<string> {
  try {
    await task();
    return " Email sent.";
  } catch (e) {
    console.error("Admin email failed", e);
    return " The email could not be sent.";
  }
}

export async function setStatusAction(_: ActionState, fd: FormData): Promise<ActionState> {
  await guard();
  const status = text(fd, "status");
  if (!["CONFIRMED", "COMPLETED", "MISSED"].includes(status)) return fail("Unknown status.");
  const a = await loadAppointment(fd);
  if (!a) return fail("Appointment not found.");

  if (status === "CONFIRMED" && a.status !== "CONFIRMED") {
    // Confirming by hand needs the slot to still be free, and the email to have no other booking.
    const clash = await prisma.appointment.findFirst({
      where: {
        id: { not: a.id },
        OR: [
          ...(a.slotId
            ? [{ slotId: a.slotId, OR: [{ status: "CONFIRMED" as const }, { status: "PENDING" as const, holdExpiresAt: { gt: new Date() } }] }]
            : []),
          { email: a.email, status: "CONFIRMED", startsAt: { gt: new Date() } },
        ],
      },
    });
    if (clash) return fail("Cannot confirm: the slot is taken or this email already has an upcoming appointment.");
    const settings = await getSettings();
    try {
      const updated = await prisma.appointment.update({
        where: { id: a.id },
        data: {
          status: "CONFIRMED",
          holdExpiresAt: null,
          codeHash: null,
          meetingLink: a.meetingLink ?? (settings.defaultMeetingLink || null),
        },
      });
      const note = await safeSend(() => sendConfirmation(updated));
      refresh();
      return ok(`Appointment confirmed.${note}`);
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") return fail("The slot was just taken by someone else.");
      throw e;
    }
  }

  await prisma.appointment.update({ where: { id: a.id }, data: { status: status as Appointment["status"] } });
  refresh();
  return ok(`Marked as ${status.toLowerCase()}.`);
}

export async function cancelAction(_: ActionState, fd: FormData): Promise<ActionState> {
  await guard();
  const a = await loadAppointment(fd);
  if (!a) return fail("Appointment not found.");
  const updated = await prisma.appointment.update({ where: { id: a.id }, data: { status: "CANCELLED", holdExpiresAt: null, codeHash: null } });
  const note = checked(fd, "notify") && a.status === "CONFIRMED" ? await safeSend(() => sendCancelled(updated, text(fd, "note"))) : "";
  refresh();
  return ok(`Appointment cancelled.${note}`);
}

export async function rescheduleAction(_: ActionState, fd: FormData): Promise<ActionState> {
  await guard();
  const id = text(fd, "id");
  const slotId = text(fd, "slotId");
  let moved: Appointment;
  try {
    const result = await prisma.$transaction(async (tx): Promise<Appointment | string> => {
      const [slot] = await tx.$queryRaw<{ id: string; startsAt: Date; durationMin: number }[]>`
        SELECT "id", "startsAt", "durationMin" FROM "Slot" WHERE "id" = ${slotId} FOR UPDATE`;
      if (!slot) return "Choose a new time.";
      const taken = await tx.appointment.findFirst({
        where: { slotId, id: { not: id }, OR: [{ status: "CONFIRMED" }, { status: "PENDING", holdExpiresAt: { gt: new Date() } }] },
      });
      if (taken) return "That time is already booked.";
      // Release a stale hold that would otherwise block the unique index.
      await tx.appointment.updateMany({ where: { slotId, status: "PENDING", id: { not: id } }, data: { status: "EXPIRED", codeHash: null } });
      const a = await tx.appointment.findUnique({ where: { id } });
      if (!a) return "Appointment not found.";
      return tx.appointment.update({
        where: { id },
        data: { slotId, startsAt: slot.startsAt, durationMin: slot.durationMin, reminderSentAt: null },
      });
    });
    if (typeof result === "string") return fail(result);
    moved = result;
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") return fail("That time is already booked.");
    throw e;
  }
  const note = checked(fd, "notify") && moved.status === "CONFIRMED" ? await safeSend(() => sendRescheduled(moved)) : "";
  refresh();
  return ok(`Appointment moved.${note}`);
}

const linkSchema = z.string().trim().url().refine((u) => u.startsWith("https://"), "Use an https:// link.");

export async function meetingLinkAction(_: ActionState, fd: FormData): Promise<ActionState> {
  await guard();
  const raw = text(fd, "link");
  const parsed = raw ? linkSchema.safeParse(raw) : null;
  if (parsed && !parsed.success) return fail("Enter a valid https:// link.");
  const a = await loadAppointment(fd);
  if (!a) return fail("Appointment not found.");
  const updated = await prisma.appointment.update({ where: { id: a.id }, data: { meetingLink: parsed?.data ?? null } });
  const note =
    checked(fd, "send") && updated.meetingLink && updated.status === "CONFIRMED" ? await safeSend(() => sendMeetingLink(updated)) : "";
  refresh();
  return ok(`${updated.meetingLink ? "Meeting link saved." : "Meeting link removed."}${note}`);
}

export async function resendConfirmationAction(_: ActionState, fd: FormData): Promise<ActionState> {
  await guard();
  const a = await loadAppointment(fd);
  if (!a || a.status !== "CONFIRMED") return fail("Only confirmed appointments can be re-sent.");
  const note = await safeSend(() => sendConfirmation(a));
  refresh();
  return ok(`Confirmation re-sent.${note}`);
}

export async function deleteAppointmentAction(_: ActionState, fd: FormData): Promise<ActionState> {
  await guard();
  await prisma.appointment.delete({ where: { id: text(fd, "id") } }).catch(() => null);
  redirect("/admin/appointments");
}

/** Deletes finished appointments older than N days, to keep stored data to a minimum. */
export async function deleteOldAppointmentsAction(_: ActionState, fd: FormData): Promise<ActionState> {
  await guard();
  const days = num(fd, "days");
  if (!Number.isInteger(days) || days < 1) return fail("Enter a number of days.");
  const before = new Date(Date.now() - days * DAY_MS);
  const { count } = await prisma.appointment.deleteMany({
    where: {
      OR: [
        { startsAt: { lt: before }, status: { in: ["COMPLETED", "MISSED", "CANCELLED", "EXPIRED", "CONFIRMED"] } },
        { status: "EXPIRED", createdAt: { lt: before } },
      ],
    },
  });
  await prisma.slot.deleteMany({ where: { startsAt: { lt: before }, appointments: { none: {} } } });
  refresh();
  return ok(`Deleted ${count} old appointment(s).`);
}

// ---------------------------------------------------------------- urgent requests

export async function approveUrgentAction(_: ActionState, fd: FormData): Promise<ActionState> {
  await guard();
  const r = await prisma.urgentRequest.findUnique({ where: { id: text(fd, "id") } });
  if (!r || r.status === "UNVERIFIED") return fail("Request not found.");
  await prisma.urgentRequest.update({ where: { id: r.id }, data: { status: "APPROVED" } });
  const note = checked(fd, "notify") ? await safeSend(() => sendMail({ to: r.email, ...emails.urgentApproved(r.lang as Lang) })) : "";
  refresh();
  return ok(`Request approved.${note}`);
}

export async function replyUrgentAction(_: ActionState, fd: FormData): Promise<ActionState> {
  await guard();
  const message = text(fd, "message");
  if (message.length < 2 || message.length > 5000) return fail("Write a reply (up to 5000 characters).");
  const r = await prisma.urgentRequest.findUnique({ where: { id: text(fd, "id") } });
  if (!r || r.status === "UNVERIFIED") return fail("Request not found.");
  try {
    await sendMail({ to: r.email, ...emails.urgentReply(r.lang as Lang, message) });
  } catch (e) {
    console.error("Urgent reply failed", e);
    return fail("The email could not be sent. Your reply was not saved.");
  }
  // The reply text itself is not stored: it lives only in the sent email.
  await prisma.urgentRequest.update({ where: { id: r.id }, data: { status: "REPLIED", repliedAt: new Date() } });
  refresh();
  return ok("Reply sent.");
}

export async function deleteUrgentAction(_: ActionState, fd: FormData): Promise<ActionState> {
  await guard();
  await prisma.urgentRequest.delete({ where: { id: text(fd, "id") } }).catch(() => null);
  refresh();
  return ok("Request deleted.");
}

// ---------------------------------------------------------------- settings

export async function saveSettingsAction(_: ActionState, fd: FormData): Promise<ActionState> {
  await guard();
  const int = (name: string, min: number, max: number) => {
    const v = num(fd, name);
    return Number.isInteger(v) && v >= min && v <= max ? v : null;
  };
  const values = {
    holdMinutes: int("holdMinutes", 3, 30),
    bookingWindowDays: int("bookingWindowDays", 1, 365),
    minNoticeMinutes: int("minNoticeMinutes", 0, 7 * 24 * 60),
    reminderMinutes: int("reminderMinutes", 10, 24 * 60),
    defaultSessionMinutes: int("defaultSessionMinutes", 10, 240),
  };
  for (const [k, v] of Object.entries(values)) if (v === null) return fail(`Check the value for ${k}.`);
  const link = text(fd, "defaultMeetingLink");
  if (link && !linkSchema.safeParse(link).success) return fail("The default meeting link must be a valid https:// link.");
  const contactEmail = text(fd, "contactEmail");
  if (!z.string().email().safeParse(contactEmail).success) return fail("Enter a valid contact email.");
  await saveSettings({
    ...(values as Omit<BookingSettings, "defaultMeetingLink" | "contactEmail" | "notifyAdminOnBooking">),
    defaultMeetingLink: link,
    contactEmail,
    notifyAdminOnBooking: checked(fd, "notifyAdminOnBooking"),
  });
  refresh();
  return ok("Settings saved.");
}

export async function saveContentAction(_: ActionState, fd: FormData): Promise<ActionState> {
  await guard();
  const stored = await getStoredContent();
  for (const lang of LANGS) {
    stored[lang] = {};
    for (const key of CONTENT_KEYS) {
      const value = text(fd, `${lang}.${key}`);
      if (value.length > 3000) return fail("Each text can be up to 3000 characters.");
      if (value) stored[lang]![key] = value;
    }
  }
  await saveContent(stored);
  refresh();
  return ok("Website text saved. Empty fields use the default text.");
}

export async function changePasswordAction(_: ActionState, fd: FormData): Promise<ActionState> {
  await guard();
  const next = String(fd.get("next") ?? "");
  if (next.length < 10) return fail("The new password must be at least 10 characters.");
  if (next !== String(fd.get("confirm") ?? "")) return fail("The new passwords do not match.");
  if (!(await changePassword(String(fd.get("current") ?? ""), next))) return fail("The current password is wrong.");
  await startSession(); // keep this browser signed in; every other session is signed out
  return ok("Password changed. Other devices have been signed out.");
}
