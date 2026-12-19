import "server-only";
import { prisma } from "./db";
import { CONTENT_KEYS, defaultContent, type Content, type Lang } from "./i18n";

export type BookingSettings = {
  holdMinutes: number; // how long a slot is held while the visitor enters the code
  bookingWindowDays: number; // how far ahead visitors can see open slots
  minNoticeMinutes: number; // slots starting sooner than this are hidden
  reminderMinutes: number; // reminder email this many minutes before the session
  defaultSessionMinutes: number;
  defaultMeetingLink: string; // used for new confirmations when set
  contactEmail: string; // shown to visitors for cancellations
  notifyAdminOnBooking: boolean;
};

export const DEFAULT_SETTINGS: BookingSettings = {
  holdMinutes: 10,
  bookingWindowDays: 30,
  minNoticeMinutes: 60,
  reminderMinutes: 60,
  defaultSessionMinutes: 45,
  defaultMeetingLink: "",
  contactEmail: process.env.SMTP_USER || "whisper.me.bd@gmail.com",
  notifyAdminOnBooking: true,
};

export async function getSettings(): Promise<BookingSettings> {
  const row = await prisma.setting.findUnique({ where: { key: "booking" } });
  return { ...DEFAULT_SETTINGS, ...((row?.value as Partial<BookingSettings>) ?? {}) };
}

export async function saveSettings(value: BookingSettings) {
  await prisma.setting.upsert({ where: { key: "booking" }, create: { key: "booking", value }, update: { value } });
}

type StoredContent = Partial<Record<Lang, Partial<Content>>>;

export async function getStoredContent(): Promise<StoredContent> {
  const row = await prisma.setting.findUnique({ where: { key: "content" } });
  return (row?.value as StoredContent) ?? {};
}

/** Website text for one language: admin edits on top of the defaults, with {contactEmail} filled in. */
export async function getContent(lang: Lang): Promise<Content> {
  const [stored, settings] = await Promise.all([getStoredContent(), getSettings()]);
  const merged = { ...defaultContent[lang] } as Content;
  for (const key of CONTENT_KEYS) {
    const custom = stored[lang]?.[key];
    if (typeof custom === "string" && custom.trim()) merged[key] = custom;
    merged[key] = merged[key].replaceAll("{contactEmail}", settings.contactEmail);
  }
  return merged;
}

export async function saveContent(value: StoredContent) {
  await prisma.setting.upsert({ where: { key: "content" }, create: { key: "content", value }, update: { value } });
}

// ---------------------------------------------------------------- peer chat (separate from booking)

export type ChatSettings = {
  enabled: boolean;
  limitHours: boolean; // only open between openFrom and openTo (Bangladesh time)
  openFrom: string; // "18:00"
  openTo: string; // "23:00"; earlier than openFrom means open past midnight
  autoBlockReports: number; // reports from different people within 24 hours that block someone
  autoBlockHours: number;
  reportKeepDays: number;
  blockedWords: string[]; // added to the built-in list
};

export const DEFAULT_CHAT_SETTINGS: ChatSettings = {
  enabled: false, // the admin turns chat on once ready to watch it
  limitHours: false,
  openFrom: "18:00",
  openTo: "23:00",
  autoBlockReports: 3,
  autoBlockHours: 24,
  reportKeepDays: 7,
  blockedWords: [],
};

export async function getChatSettings(): Promise<ChatSettings> {
  const row = await prisma.setting.findUnique({ where: { key: "chat" } });
  return { ...DEFAULT_CHAT_SETTINGS, ...((row?.value as Partial<ChatSettings>) ?? {}) };
}

export async function saveChatSettings(value: ChatSettings) {
  await prisma.setting.upsert({ where: { key: "chat" }, create: { key: "chat", value }, update: { value } });
}
