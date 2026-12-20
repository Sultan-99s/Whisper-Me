import { timingSafeEqual } from "node:crypto";
import { sendReminder } from "@/lib/booking";
import { cleanupChat } from "@/lib/chat";
import { prisma } from "@/lib/db";
import { sendFeedbackInvites } from "@/lib/feedback";
import { env } from "@/lib/env";
import { getSettings } from "@/lib/settings";
import { DAY_MS } from "@/lib/time";

// Called every 10 minutes by cron-job.org (and once a day by Vercel as a backup).
// Sends reminders, releases expired holds and removes leftovers. It also keeps the
// free Supabase database from pausing for inactivity.

function authorised(request: Request): boolean {
  const header = request.headers.get("authorization") ?? "";
  const given = header.startsWith("Bearer ") ? header.slice(7) : new URL(request.url).searchParams.get("key") ?? "";
  const a = Buffer.from(given);
  const b = Buffer.from(env.cronSecret);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function GET(request: Request) {
  if (!authorised(request)) return new Response("Unauthorized", { status: 401 });
  const settings = await getSettings();
  const now = new Date();

  const expired = await prisma.appointment.updateMany({
    where: { status: "PENDING", holdExpiresAt: { lte: now } },
    data: { status: "EXPIRED", codeHash: null },
  });

  // Claim each due reminder atomically, so two overlapping runs never send the same one twice.
  const due = await prisma.appointment.findMany({
    where: {
      status: "CONFIRMED",
      reminderSentAt: null,
      startsAt: { gt: now, lte: new Date(now.getTime() + settings.reminderMinutes * 60_000) },
    },
  });
  let reminders = 0;
  for (const appt of due) {
    const claimed = await prisma.appointment.updateMany({ where: { id: appt.id, reminderSentAt: null }, data: { reminderSentAt: now } });
    if (claimed.count === 0) continue;
    try {
      await sendReminder(appt);
      reminders++;
    } catch (e) {
      console.error("Reminder failed", appt.id, e);
      await prisma.appointment.update({ where: { id: appt.id }, data: { reminderSentAt: null } }); // retry next run
    }
  }

  const unverified = await prisma.urgentRequest.deleteMany({
    where: { status: "UNVERIFIED", createdAt: { lt: new Date(now.getTime() - DAY_MS) } },
  });
  // Raw SQL, like the code that writes these counters, so both compare times the same way.
  const counters = await prisma.$executeRaw`DELETE FROM "RateLimit" WHERE "resetAt" < ${new Date(now.getTime() - DAY_MS)}`;
  let feedbackInvites = 0;
  try {
    feedbackInvites = await sendFeedbackInvites(now);
  } catch (e) {
    console.error("Feedback invites failed", e); // never let this stop the rest of the cleanup
  }
  const chat = await cleanupChat(now); // peer chat: abandoned chats, expired reports and blocks

  return Response.json({
    ok: true,
    releasedHolds: expired.count,
    remindersSent: reminders,
    removedUnverifiedUrgent: unverified.count,
    removedCounters: counters,
    feedbackInvites,
    chat,
  });
}
