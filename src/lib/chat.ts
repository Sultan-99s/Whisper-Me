import "server-only";
import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { checkMessage } from "./chat-filter";
import { prisma } from "./db";
import { allow, clientIp, fingerprint } from "./rate-limit";
import { getChatSettings, type ChatSettings } from "./settings";
import { dhakaParts, DAY_MS } from "./time";

// Peer chat: anonymous one-to-one chat between strangers, separate from scheduling.
// Browsers poll /api/chat every second or two (Vercel functions cannot hold open
// connections). Messages exist only while the room exists: leaving, skipping, closing
// the tab or going silent deletes the room and its messages. A report copies that one
// conversation into ChatReport for the admin, and it is deleted after a few days.

const COOKIE = "wm_chat";
export const ONLINE_SECONDS = 30; // counted as "here now" if seen this recently
const PARTNER_GONE_SECONDS = 45; // the other person stopped polling: end the chat
const REMATCH_AFTER_SECONDS = 20; // after a skip, the same two people are not matched again this soon
const TOUCH_EVERY_MS = 5_000; // write lastSeen at most this often

export const REPORT_REASONS = ["harassment", "sexual", "personal_info", "hate", "spam", "self_harm", "other"] as const;
export type ReportReason = (typeof REPORT_REASONS)[number];

export type Client = { clientId: string; ipHash: string };

const secondsAgo = (s: number, now = new Date()) => new Date(now.getTime() - s * 1000);

/** The visitor's random chat id (an httpOnly cookie), created on first use. */
export async function getClient(): Promise<Client> {
  const jar = await cookies();
  let clientId = jar.get(COOKIE)?.value ?? "";
  if (!/^[0-9a-f-]{36}$/.test(clientId)) {
    clientId = randomUUID();
    jar.set(COOKIE, clientId, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 365 * 24 * 3600,
    });
  }
  return { clientId, ipHash: fingerprint(await clientIp()) };
}

export function isOpenNow(s: ChatSettings, now = new Date()): boolean {
  if (!s.enabled) return false;
  if (!s.limitHours) return true;
  const t = dhakaParts(now).time;
  return s.openFrom <= s.openTo ? t >= s.openFrom && t < s.openTo : t >= s.openFrom || t < s.openTo;
}

export async function activeBlock(c: Client, now = new Date()) {
  return prisma.chatBlock.findFirst({
    where: { until: { gt: now }, OR: [{ clientId: c.clientId }, { ipHash: c.ipHash }] },
    orderBy: { until: "desc" },
    select: { until: true },
  });
}

export async function onlineCounts(now = new Date()) {
  const fresh = secondsAgo(ONLINE_SECONDS, now);
  const [online, waiting] = await Promise.all([
    prisma.chatPresence.count({ where: { lastSeen: { gt: fresh } } }),
    prisma.chatPresence.count({ where: { lastSeen: { gt: fresh }, state: "WAITING" } }),
  ]);
  return { online, waiting };
}

/** Reads this visitor's presence row, creating it or refreshing lastSeen as needed. */
async function touch(c: Client, now = new Date()) {
  const row = await prisma.chatPresence.findUnique({ where: { clientId: c.clientId } });
  if (row && now.getTime() - row.lastSeen.getTime() < TOUCH_EVERY_MS && row.ipHash === c.ipHash) return row;
  // One atomic query (INSERT … ON CONFLICT), so two requests arriving together, or a row
  // removed by cleanup in between, cannot make this fail.
  return prisma.chatPresence.upsert({
    where: { clientId: c.clientId },
    create: { clientId: c.clientId, ipHash: c.ipHash, lastSeen: now },
    update: { lastSeen: now, ipHash: c.ipHash },
  });
}

// ---------------------------------------------------------------- lobby

export async function lobby(c: Client) {
  const now = new Date();
  const settings = await getChatSettings();
  await touch(c, now); // first, so the visitor counts themselves
  const [counts, block] = await Promise.all([onlineCounts(now), activeBlock(c, now)]);
  if (Math.random() < 0.05) await cleanupChat(now).catch(() => {}); // keep tables small between cron runs
  return {
    open: isOpenNow(settings, now),
    enabled: settings.enabled,
    hours: settings.limitHours ? { from: settings.openFrom, to: settings.openTo } : null,
    blockedUntil: block?.until.toISOString() ?? null,
    ...counts,
  };
}

// ---------------------------------------------------------------- matching

/** Pairs this visitor with someone who is waiting, or leaves them waiting. One match at a time. */
async function tryMatch(clientId: string, now: Date) {
  return prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(727274)`;
    const me = await tx.chatPresence.findUnique({ where: { clientId } });
    if (!me || me.state !== "WAITING") return me;
    const justSkipped = me.lastPartner && me.waitingSince && now.getTime() - me.waitingSince.getTime() < REMATCH_AFTER_SECONDS * 1000;
    const partner = await tx.chatPresence.findFirst({
      where: {
        state: "WAITING",
        lastSeen: { gt: secondsAgo(ONLINE_SECONDS, now) },
        clientId: { notIn: justSkipped ? [clientId, me.lastPartner!] : [clientId] },
        ...(justSkipped ? { OR: [{ lastPartner: null }, { lastPartner: { not: clientId } }] } : {}),
      },
      orderBy: { waitingSince: "asc" },
    });
    if (!partner) return me;
    const room = await tx.chatRoom.create({ data: { a: partner.clientId, b: clientId } });
    await tx.chatPresence.updateMany({
      where: { clientId: { in: [clientId, partner.clientId] } },
      data: { state: "CHATTING", roomId: room.id, waitingSince: null },
    });
    return { ...me, state: "CHATTING" as const, roomId: room.id };
  });
}

export type StartResult = { ok: true } | { ok: false; error: "closed" | "blocked" | "too_fast"; until?: string };

export async function startSearch(c: Client): Promise<StartResult> {
  const now = new Date();
  const [settings, block] = await Promise.all([getChatSettings(), activeBlock(c, now)]);
  if (block) return { ok: false, error: "blocked", until: block.until.toISOString() };
  if (!isOpenNow(settings, now)) return { ok: false, error: "closed" };
  if (!(await allow(`chat-start:${c.clientId}`, 30, 600))) return { ok: false, error: "too_fast" };

  const me = await touch(c, now);
  if (me.roomId) await endRoom(me.roomId, c.clientId);
  await prisma.chatPresence.update({
    where: { clientId: c.clientId },
    data: { state: "WAITING", roomId: null, waitingSince: now, lastSeen: now },
  });
  await tryMatch(c.clientId, now);
  return { ok: true };
}

// ---------------------------------------------------------------- polling

export type ChatMessageOut = { id: number; mine: boolean; body: string; crisis: boolean; at: string };
export type PollResult =
  | { state: "idle" | "waiting"; online: number; waiting: number }
  | { state: "chatting"; messages: ChatMessageOut[] }
  | { state: "ended" };

export async function poll(c: Client, afterId: number): Promise<PollResult> {
  const now = new Date();
  let me = await touch(c, now);

  if (me.state === "WAITING") {
    me = (await tryMatch(c.clientId, now)) ?? me; // also retried here, in case two people started together
    if (me.state === "WAITING") return { state: "waiting", ...(await onlineCounts(now)) };
  }

  if (me.state === "CHATTING" && me.roomId) {
    const room = await prisma.chatRoom.findUnique({ where: { id: me.roomId } });
    if (!room) {
      await prisma.chatPresence.update({ where: { clientId: c.clientId }, data: { state: "IDLE", roomId: null } });
      return { state: "ended" };
    }
    const partnerId = room.a === c.clientId ? room.b : room.a;
    const partner = await prisma.chatPresence.findUnique({ where: { clientId: partnerId }, select: { lastSeen: true, roomId: true } });
    if (!partner || partner.roomId !== room.id || partner.lastSeen < secondsAgo(PARTNER_GONE_SECONDS, now)) {
      await endRoom(room.id, partnerId);
      await prisma.chatPresence.update({ where: { clientId: c.clientId }, data: { state: "IDLE", roomId: null } });
      return { state: "ended" };
    }
    const messages = await prisma.chatMessage.findMany({
      where: { roomId: room.id, id: { gt: afterId } },
      orderBy: { id: "asc" },
      take: 100,
    });
    return {
      state: "chatting",
      messages: messages.map((m) => ({ id: m.id, mine: m.sender === c.clientId, body: m.body, crisis: m.crisis, at: m.createdAt.toISOString() })),
    };
  }

  return { state: "idle", ...(await onlineCounts(now)) };
}

// ---------------------------------------------------------------- sending

export type SendResult =
  | { ok: true; message: ChatMessageOut }
  | { ok: false; error: "not_in_chat" | "blocked" | "too_fast" | "empty" | "long" | "contact" | "link" | "abuse"; until?: string };

export async function sendMessage(c: Client, text: string): Promise<SendResult> {
  const now = new Date();
  const [me, block, settings] = await Promise.all([touch(c, now), activeBlock(c, now), getChatSettings()]);
  if (block) {
    if (me.roomId) await endRoom(me.roomId, c.clientId);
    return { ok: false, error: "blocked", until: block.until.toISOString() };
  }
  if (me.state !== "CHATTING" || !me.roomId) return { ok: false, error: "not_in_chat" };
  if (!(await allow(`chat-msg:${c.clientId}`, 12, 15))) return { ok: false, error: "too_fast" };

  const checked = checkMessage(String(text ?? ""), settings.blockedWords);
  if (!checked.ok) return { ok: false, error: checked.reason };

  try {
    const m = await prisma.chatMessage.create({ data: { roomId: me.roomId, sender: c.clientId, body: checked.body, crisis: checked.crisis } });
    return { ok: true, message: { id: m.id, mine: true, body: m.body, crisis: m.crisis, at: m.createdAt.toISOString() } };
  } catch {
    return { ok: false, error: "not_in_chat" }; // the room was deleted a moment ago
  }
}

// ---------------------------------------------------------------- leaving and reporting

/** Deletes a room and its messages. The other person notices on their next poll. */
async function endRoom(roomId: string, leaverId: string) {
  const room = await prisma.chatRoom.findUnique({ where: { id: roomId } });
  if (!room) return;
  const partnerId = room.a === leaverId ? room.b : room.a;
  await prisma.$transaction([
    prisma.chatRoom.deleteMany({ where: { id: roomId } }),
    prisma.chatPresence.updateMany({ where: { clientId: leaverId }, data: { state: "IDLE", roomId: null, lastPartner: partnerId } }),
    prisma.chatPresence.updateMany({ where: { clientId: partnerId }, data: { lastPartner: leaverId } }),
  ]);
}

export async function leave(c: Client) {
  const me = await prisma.chatPresence.findUnique({ where: { clientId: c.clientId } });
  if (!me) return;
  if (me.roomId) await endRoom(me.roomId, c.clientId);
  else await prisma.chatPresence.update({ where: { clientId: c.clientId }, data: { state: "IDLE", waitingSince: null } });
}

export type ReportResult = { ok: true } | { ok: false; error: "not_in_chat" | "too_fast" };

export async function report(c: Client, reason: string, note: string): Promise<ReportResult> {
  const now = new Date();
  const me = await prisma.chatPresence.findUnique({ where: { clientId: c.clientId } });
  const room = me?.roomId ? await prisma.chatRoom.findUnique({ where: { id: me.roomId }, include: { messages: { orderBy: { id: "asc" } } } }) : null;
  if (!room) return { ok: false, error: "not_in_chat" };
  if (!(await allow(`chat-report:${c.clientId}`, 5, 3600))) return { ok: false, error: "too_fast" };

  const settings = await getChatSettings();
  const reportedId = room.a === c.clientId ? room.b : room.a;
  const reported = await prisma.chatPresence.findUnique({ where: { clientId: reportedId }, select: { ipHash: true } });
  const created = await prisma.chatReport.create({
    data: {
      reason: (REPORT_REASONS as readonly string[]).includes(reason) ? reason : "other",
      note: note.trim().slice(0, 300) || null,
      reporterId: c.clientId,
      reportedId,
      reportedIp: reported?.ipHash ?? "",
      transcript: room.messages.map((m) => ({ from: m.sender === c.clientId ? "reporter" : "reported", body: m.body, at: m.createdAt.toISOString() })),
      expiresAt: new Date(now.getTime() + settings.reportKeepDays * DAY_MS),
    },
  });
  await endRoom(room.id, c.clientId);

  // Reported by enough different people in a day: block that browser for a while.
  const reporters = await prisma.chatReport.groupBy({
    by: ["reporterId"],
    where: { reportedId, createdAt: { gt: new Date(now.getTime() - DAY_MS) } },
  });
  if (reporters.length >= settings.autoBlockReports && !(await prisma.chatBlock.findFirst({ where: { clientId: reportedId, until: { gt: now } } }))) {
    await prisma.chatBlock.create({
      data: {
        clientId: reportedId,
        reason: `Reported by ${reporters.length} people within 24 hours`,
        auto: true,
        reportId: created.id,
        until: new Date(now.getTime() + settings.autoBlockHours * 3600_000),
      },
    });
  }
  return { ok: true };
}

// ---------------------------------------------------------------- housekeeping

/** Removes people who left without saying so, their rooms, and expired reports and blocks. */
export async function cleanupChat(now = new Date()) {
  const presence = await prisma.chatPresence.deleteMany({ where: { lastSeen: { lt: secondsAgo(120, now) } } });
  // Raw SQL with a JS date, so the comparison uses the same clock as the rows.
  const rooms = await prisma.$executeRaw`
    DELETE FROM "ChatRoom" r WHERE NOT EXISTS (
      SELECT 1 FROM "ChatPresence" p WHERE p."roomId" = r."id" AND p."lastSeen" > ${secondsAgo(PARTNER_GONE_SECONDS, now)}
    )`;
  const reports = await prisma.chatReport.deleteMany({ where: { expiresAt: { lt: now } } });
  const blocks = await prisma.chatBlock.deleteMany({ where: { until: { lt: now } } });
  return { presence: presence.count, rooms, reports: reports.count, blocks: blocks.count };
}

/** Admin: end every chat now (for example when turning chat off). */
export async function endAllChats() {
  const rooms = await prisma.chatRoom.deleteMany({});
  await prisma.chatPresence.updateMany({ where: { state: { not: "IDLE" } }, data: { state: "IDLE", roomId: null, waitingSince: null } });
  return rooms.count;
}
