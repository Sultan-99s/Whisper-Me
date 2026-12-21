import "server-only";
import bcrypt from "bcryptjs";
import { jwtVerify, SignJWT } from "jose";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { timingSafeEqual } from "node:crypto";
import { adminEnabled } from "./admin-access";
import { prisma } from "./db";
import { env } from "./env";

// One shared admin account. The password starts as ADMIN_PASSWORD and can be changed
// in Settings; the new one is stored only as a bcrypt hash. Changing it signs out
// every existing session, because sessions carry the password version.

export const SESSION_COOKIE = "wm_admin";
const SESSION_HOURS = 12;

type AdminAuth = { hash: string; version: number };

async function getAuthRow(): Promise<AdminAuth | null> {
  const row = await prisma.setting.findUnique({ where: { key: "adminAuth" } });
  return (row?.value as AdminAuth) ?? null;
}

const key = () => new TextEncoder().encode(env.appSecret);

function safeEqual(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export async function checkCredentials(username: string, password: string): Promise<boolean> {
  if (!adminEnabled()) return false;
  const auth = await getAuthRow();
  const userOk = safeEqual(username, env.adminUsername);
  const passOk = auth
    ? await bcrypt.compare(password, auth.hash)
    : Boolean(env.adminPassword) && safeEqual(password, env.adminPassword);
  return userOk && passOk;
}

export async function startSession() {
  const version = (await getAuthRow())?.version ?? 0;
  const token = await new SignJWT({ v: version })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject("admin")
    .setIssuedAt()
    .setExpirationTime(`${SESSION_HOURS}h`)
    .sign(key());
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_HOURS * 3600,
  });
}

export async function endSession() {
  (await cookies()).delete(SESSION_COOKIE);
}

export async function isAdmin(): Promise<boolean> {
  if (!adminEnabled()) return false; // closes every admin page, action and API route
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return false;
  try {
    const { payload } = await jwtVerify(token, key(), { algorithms: ["HS256"], subject: "admin" });
    const version = (await getAuthRow())?.version ?? 0;
    return payload.v === version;
  } catch {
    return false;
  }
}

/** Call at the top of every admin page and admin action. */
export async function requireAdmin() {
  if (!(await isAdmin())) redirect("/admin/login");
}

export async function changePassword(current: string, next: string): Promise<boolean> {
  if (!(await checkCredentials(env.adminUsername, current))) return false;
  const old = await getAuthRow();
  const value: AdminAuth = { hash: await bcrypt.hash(next, 12), version: (old?.version ?? 0) + 1 };
  await prisma.setting.upsert({ where: { key: "adminAuth" }, create: { key: "adminAuth", value }, update: { value } });
  return true;
}
