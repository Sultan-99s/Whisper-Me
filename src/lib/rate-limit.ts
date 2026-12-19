import "server-only";
import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { prisma } from "./db";
import { env } from "./env";

/**
 * Counts an action against a fixed time window. Returns false once the limit is passed.
 * Stored in the database because serverless functions keep no memory between requests.
 */
export async function allow(key: string, limit: number, windowSeconds: number): Promise<boolean> {
  const now = new Date();
  const resetAt = new Date(now.getTime() + windowSeconds * 1000);
  const rows = await prisma.$queryRaw<{ count: number }[]>`
    INSERT INTO "RateLimit" ("key", "count", "resetAt") VALUES (${key}, 1, ${resetAt})
    ON CONFLICT ("key") DO UPDATE SET
      "count"   = CASE WHEN "RateLimit"."resetAt" <= ${now} THEN 1 ELSE "RateLimit"."count" + 1 END,
      "resetAt" = CASE WHEN "RateLimit"."resetAt" <= ${now} THEN ${resetAt} ELSE "RateLimit"."resetAt" END
    RETURNING "count"`;
  return rows[0].count <= limit;
}

/** A short one-way fingerprint, so raw IP addresses and emails are never stored in counters. */
export function fingerprint(value: string): string {
  return createHash("sha256").update(`${env.appSecret}:${value}`).digest("hex").slice(0, 24);
}

export async function clientIp(): Promise<string> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0].trim() || h.get("x-real-ip") || "unknown";
}

export async function allowIp(action: string, limit: number, windowSeconds: number): Promise<boolean> {
  return allow(`ip:${action}:${fingerprint(await clientIp())}`, limit, windowSeconds);
}

export async function allowEmail(action: string, email: string, limit: number, windowSeconds: number): Promise<boolean> {
  return allow(`email:${action}:${fingerprint(email)}`, limit, windowSeconds);
}
