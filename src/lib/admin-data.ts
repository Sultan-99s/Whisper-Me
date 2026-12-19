import "server-only";
import { AppointmentStatus, type Prisma } from "@prisma/client";
import { prisma } from "./db";
import { addDays, dhakaToUtc, isValidDate } from "./time";

export type SearchParams = Record<string, string | string[] | undefined>;
export const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export type ApptFilters = { q: string; status: string; from: string; to: string };

export function parseApptFilters(sp: SearchParams): ApptFilters {
  const status = first(sp.status);
  return {
    q: first(sp.q).trim().slice(0, 100),
    status: status === "ALL" || status in AppointmentStatus ? status : "",
    from: isValidDate(first(sp.from)) ? first(sp.from) : "",
    to: isValidDate(first(sp.to)) ? first(sp.to) : "",
  };
}

/** By default expired holds are hidden; choose "All" to include them. */
export function apptWhere(f: ApptFilters): Prisma.AppointmentWhereInput {
  const where: Prisma.AppointmentWhereInput = {};
  if (f.status && f.status !== "ALL") where.status = f.status as AppointmentStatus;
  else if (!f.status) where.status = { not: "EXPIRED" };
  if (f.q) where.email = { contains: f.q.toLowerCase(), mode: "insensitive" };
  if (f.from || f.to) {
    where.startsAt = {
      ...(f.from ? { gte: dhakaToUtc(f.from) } : {}),
      ...(f.to ? { lt: dhakaToUtc(addDays(f.to, 1)) } : {}),
    };
  }
  return where;
}

/** Slots that can take an appointment right now (for rescheduling). */
export async function freeFutureSlots() {
  const now = new Date();
  return prisma.slot.findMany({
    where: {
      startsAt: { gt: now },
      appointments: { none: { OR: [{ status: "CONFIRMED" }, { status: "PENDING", holdExpiresAt: { gt: now } }] } },
    },
    orderBy: { startsAt: "asc" },
    take: 300,
  });
}
