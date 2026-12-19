import "server-only";
import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import { env } from "./env";

export const MAX_CODE_ATTEMPTS = 5;
export const MAX_CODE_SENDS = 3;
export const RESEND_COOLDOWN_MS = 60_000;

export function newCode(): string {
  return randomInt(0, 1_000_000).toString().padStart(6, "0");
}

// Codes are never stored in plain text. The hash is tied to the record it belongs to.
export function hashCode(purpose: string, recordId: string, code: string): string {
  return createHmac("sha256", env.appSecret).update(`${purpose}:${recordId}:${code}`).digest("hex");
}

export function codeMatches(purpose: string, recordId: string, code: string, storedHash: string | null): boolean {
  if (!storedHash || !/^\d{6}$/.test(code)) return false;
  const a = Buffer.from(hashCode(purpose, recordId, code), "hex");
  const b = Buffer.from(storedHash, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}
