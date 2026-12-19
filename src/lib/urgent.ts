import "server-only";
import { z } from "zod";
import { prisma } from "./db";
import { codeMatches, hashCode, MAX_CODE_ATTEMPTS, MAX_CODE_SENDS, newCode, RESEND_COOLDOWN_MS } from "./codes";
import { emails, sendMail } from "./email";
import { env } from "./env";
import type { Lang } from "./i18n";
import type { UrgentRequest } from "@prisma/client";
import type { Fail } from "./booking";

const CODE_MINUTES = 15;
export const reasonSchema = z.string().trim().min(3).max(1000);

/** Saves the request as UNVERIFIED (hidden from the admin) and emails a code. */
export async function createUrgent(input: { email: string; reason: string; lang: Lang }) {
  const now = new Date();
  const req = await prisma.urgentRequest.create({
    data: {
      email: input.email,
      reason: input.reason,
      lang: input.lang,
      codeExpiresAt: new Date(now.getTime() + CODE_MINUTES * 60_000),
      codeSends: 1,
      codeSentAt: now,
    },
  });
  const code = newCode();
  await prisma.urgentRequest.update({ where: { id: req.id }, data: { codeHash: hashCode("urgent", req.id, code) } });
  try {
    await sendMail({ to: input.email, ...emails.urgentCode(input.lang, code) });
  } catch (e) {
    console.error("Failed to send urgent code", e);
    await prisma.urgentRequest.delete({ where: { id: req.id } });
    return { ok: false, error: "email_failed" } satisfies Fail;
  }
  return {
    ok: true as const,
    requestId: req.id,
    codeExpiresAt: req.codeExpiresAt!.toISOString(),
    resendAt: new Date(Date.now() + RESEND_COOLDOWN_MS).toISOString(),
  };
}

export async function verifyUrgent(id: string, code: string) {
  const outcome = await prisma.$transaction(async (tx): Promise<{ ok: true; req: UrgentRequest; already: boolean } | Fail> => {
    await tx.$queryRaw`SELECT "id" FROM "UrgentRequest" WHERE "id" = ${id} FOR UPDATE`;
    const r = await tx.urgentRequest.findUnique({ where: { id } });
    const now = new Date();
    if (!r) return { ok: false, error: "not_found" } satisfies Fail;
    if (r.status !== "UNVERIFIED") return { ok: true, req: r, already: true };
    if (!r.codeExpiresAt || r.codeExpiresAt <= now) return { ok: false, error: "expired" } satisfies Fail;
    if (!codeMatches("urgent", id, code, r.codeHash)) {
      const attempts = r.codeAttempts + 1;
      if (attempts >= MAX_CODE_ATTEMPTS) {
        await tx.urgentRequest.delete({ where: { id } });
        return { ok: false, error: "too_many" } satisfies Fail;
      }
      await tx.urgentRequest.update({ where: { id }, data: { codeAttempts: attempts } });
      return { ok: false, error: "wrong_code", n: MAX_CODE_ATTEMPTS - attempts } satisfies Fail;
    }
    const req = await tx.urgentRequest.update({
      where: { id },
      data: { status: "NEW", verifiedAt: now, codeHash: null, codeExpiresAt: null },
    });
    return { ok: true, req, already: false };
  });
  if (!outcome.ok) return outcome;

  if (!outcome.already) {
    const { req } = outcome;
    await sendMail({ to: req.email, ...emails.urgentReceived(req.lang as Lang) }).catch((e) =>
      console.error("Failed to send urgent acknowledgement", e),
    );
    // The admin notification deliberately leaves out the reason and the email address.
    if (env.smtpUser) {
      await sendMail({ to: env.smtpUser, ...emails.adminNewUrgent(`${env.appUrl}/admin/urgent`) }).catch((e) =>
        console.error("Failed to notify admin", e),
      );
    }
  }
  return { ok: true as const };
}

export async function resendUrgentCode(id: string) {
  const outcome = await prisma.$transaction(async (tx): Promise<{ ok: true; req: UrgentRequest; code: string } | Fail> => {
    await tx.$queryRaw`SELECT "id" FROM "UrgentRequest" WHERE "id" = ${id} FOR UPDATE`;
    const r = await tx.urgentRequest.findUnique({ where: { id } });
    const now = new Date();
    if (!r || r.status !== "UNVERIFIED") return { ok: false, error: "not_found" } satisfies Fail;
    if (!r.codeExpiresAt || r.codeExpiresAt <= now) return { ok: false, error: "expired" } satisfies Fail;
    if (r.codeSends >= MAX_CODE_SENDS) return { ok: false, error: "resend_limit" } satisfies Fail;
    if (r.codeSentAt && now.getTime() - r.codeSentAt.getTime() < RESEND_COOLDOWN_MS) {
      return { ok: false, error: "resend_wait" } satisfies Fail;
    }
    const code = newCode();
    const req = await tx.urgentRequest.update({
      where: { id },
      data: { codeHash: hashCode("urgent", id, code), codeSends: r.codeSends + 1, codeSentAt: now, codeAttempts: 0 },
    });
    return { ok: true, req, code };
  });
  if (!outcome.ok) return outcome;
  try {
    await sendMail({ to: outcome.req.email, ...emails.urgentCode(outcome.req.lang as Lang, outcome.code) });
  } catch (e) {
    console.error("Failed to resend urgent code", e);
    return { ok: false, error: "email_failed" } satisfies Fail;
  }
  return { ok: true as const, resendAt: new Date(Date.now() + RESEND_COOLDOWN_MS).toISOString() };
}
