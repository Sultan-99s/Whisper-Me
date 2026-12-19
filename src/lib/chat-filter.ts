// Checks one peer-chat message before it is delivered. Runs on the server only, so a
// modified browser cannot skip it. No filter can catch every way of sharing contact
// details; this one catches the common ones in English, Bangla and Banglish.

export const MAX_MESSAGE_LENGTH = 500;

export type FilterResult =
  | { ok: true; body: string; crisis: boolean }
  | { ok: false; reason: "empty" | "long" | "contact" | "link" | "abuse" };

// ---------------------------------------------------------------- normalising

const BN_DIGITS = "০১২৩৪৫৬৭৮৯";

function normalise(text: string): string {
  return text
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[০-৯]/g, (d) => String(BN_DIGITS.indexOf(d)));
}

/** For word lists: undo common letter swaps and stretched letters ("fuuuck", "b1tch"). */
function squash(text: string): string {
  return text
    .replace(/[0@]/g, (c) => (c === "0" ? "o" : "a"))
    .replace(/1/g, "i")
    .replace(/3/g, "e")
    .replace(/4/g, "a")
    .replace(/[5$]/g, "s")
    .replace(/(.)\1+/gu, "$1");
}

const normaliseAll = (list: string[]) => [...new Set(list.map(normalise))];

const tokens = (text: string) => text.match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];

// ---------------------------------------------------------------- contact details

// Number words, so "zero one seven…" or "শূন্য এক সাত…" count as digits too.
const NUMBER_WORD_LIST: Record<string, string> = {
  zero: "0", oh: "0", one: "1", two: "2", three: "3", four: "4", five: "5", six: "6", seven: "7", eight: "8", nine: "9",
  shunno: "0", shunyo: "0", ek: "1", dui: "2", tin: "3", char: "4", pach: "5", panch: "5", choy: "6", chhoy: "6", sat: "7", saat: "7", noy: "9",
  "শূন্য": "0", "শুন্য": "0", "এক": "1", "দুই": "2", "তিন": "3", "চার": "4", "পাঁচ": "5", "ছয়": "6", "সাত": "7", "আট": "8", "নয়": "9",
};
// Lists are normalised the same way as messages (NFKC splits some Bangla letters in two).
const NUMBER_WORDS = Object.fromEntries(Object.entries(NUMBER_WORD_LIST).map(([k, v]) => [normalise(k), v]));

/** Seven or more digits close together (written as digits, words or a mix) look like a phone number. */
function hasPhoneNumber(text: string): boolean {
  let run = 0;
  for (const tok of tokens(text)) {
    if (/^\d+$/.test(tok)) run += tok.length;
    else if (NUMBER_WORDS[tok]) run += 1;
    else run = 0;
    if (run >= 7) return true;
  }
  return false;
}

const EMAIL = /[\p{L}\p{N}._%+-]+\s*(?:@|\(at\)|\[at\]|\s+at\s+)\s*[\p{L}\p{N}-]+\s*(?:\.|\(dot\)|\[dot\]|\s+dot\s+)\s*[a-z]{2,}/u;
const LINK = /(?:https?:\/\/|www\.)\S+|\b[\p{L}\p{N}-]+\s*\.\s*(?:com|net|org|io|me|bd|co|xyz|app|link|ly|gg|in|info|biz|site|online|top|to)\b/u;
const HANDLE = /(?:^|\s)@[\p{L}\p{N}._]{2,}/u;

const PLATFORMS = normaliseAll([
  "whatsapp", "whats app", "watsapp", "wp", "imo", "telegram", "tg", "viber", "signal", "snapchat", "snap", "instagram", "insta", "ig",
  "facebook", "fb", "messenger", "tiktok", "discord", "twitter", "gmail", "hotmail", "yahoo", "outlook", "skype", "linkedin", "threads",
  "হোয়াটসঅ্যাপ", "ইমো", "টেলিগ্রাম", "ভাইবার", "ইনস্টা", "ইনস্টাগ্রাম", "ফেসবুক", "মেসেঞ্জার", "টিকটক", "জিমেইল",
]);
const CONTACT_WORDS = normaliseAll([
  "number", "num", "phone", "call me", "text me", "add me", "dm", "inbox", "id", "account", "username", "user name", "follow", "contact",
  "নম্বর", "নাম্বার", "ফোন", "কল", "অ্যাড", "এড", "ইনবক্স", "আইডি", "একাউন্ট", "অ্যাকাউন্ট", "নক",
]);

function hasWord(text: string, list: string[]): boolean {
  return list.some((w) => (/^[a-z ]+$/.test(w) ? new RegExp(`(^|[^a-z])${w}([^a-z]|$)`).test(text) : text.includes(w)));
}

/** A platform name together with an id-like word or a contact request ("my insta is rahim_99", "add me on fb"). */
function hasSocialContact(text: string): boolean {
  if (!hasWord(text, PLATFORMS)) return false;
  const idLike = tokens(text).some((t) => /[a-z]/.test(t) && /\d/.test(t)) || /[a-z0-9][._][a-z0-9]/.test(text);
  return idLike || hasWord(text, CONTACT_WORDS);
}

// ---------------------------------------------------------------- abuse and crisis

/** Built-in list; the admin can add more words in Chat settings. Words a person might need to describe what happened to them are left out on purpose. */
export const DEFAULT_BLOCKED_WORDS = [
  "fuck", "fucker", "motherfucker", "bitch", "slut", "whore", "cunt", "dick", "pussy", "bastard", "faggot", "nigger", "kys", "kill yourself",
  "magi", "khanki", "chod", "choda", "chudi", "chudir", "bokachoda", "madarchod", "bainchod", "harami", "haramjada", "haramzada", "shuorer bacha", "kuttar bacha", "beshya",
  "মাগি", "মাগী", "খানকি", "চোদ", "চুদ", "বোকাচোদা", "মাদারচোদ", "হারামজাদা", "হারামি", "শুয়োরের বাচ্চা", "কুত্তার বাচ্চা", "বেশ্যা", "মরে যা", "মর গিয়ে",
];

function hasBlockedWord(text: string, words: string[]): boolean {
  const plain = squash(text);
  const plainTokens = tokens(plain);
  return words.some((raw) => {
    const w = squash(normalise(raw.trim()));
    if (!w) return false;
    if (!/^[a-z ]+$/.test(w)) return plain.includes(w); // Bangla: match inside words too
    if (w.includes(" ")) return new RegExp(`(^|[^a-z])${w}([^a-z]|$)`).test(plain);
    return plainTokens.some((t) => t === w || (w.length >= 5 && t.startsWith(w)));
  });
}

const CRISIS_PHRASES = normaliseAll([
  "suicide", "suicidal", "kill myself", "killing myself", "end my life", "ending my life", "want to die", "wanna die", "self harm", "self-harm",
  "cut myself", "cutting myself", "hurt myself", "overdose", "no reason to live", "better off dead",
  "atmohotta", "attohotta", "morte chai", "more jete chai", "bachte chai na",
  "আত্মহত্যা", "আত্মহনন", "মরে যেতে চাই", "মরতে চাই", "বাঁচতে চাই না", "নিজেকে শেষ", "নিজের ক্ষতি", "নিজেকে আঘাত", "আর বাঁচব না",
]);

// ---------------------------------------------------------------- the check

export function checkMessage(input: string, extraBlockedWords: string[] = []): FilterResult {
  const body = input.replace(/\r\n?/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  if (!body) return { ok: false, reason: "empty" };
  if (body.length > MAX_MESSAGE_LENGTH) return { ok: false, reason: "long" };

  const text = normalise(body);
  if (EMAIL.test(text) || HANDLE.test(text) || hasPhoneNumber(text) || hasSocialContact(text)) return { ok: false, reason: "contact" };
  if (LINK.test(text)) return { ok: false, reason: "link" };
  if (hasBlockedWord(text, [...DEFAULT_BLOCKED_WORDS, ...extraBlockedWords])) return { ok: false, reason: "abuse" };

  // Crisis messages are still delivered: talking matters. Both people are shown help numbers.
  return { ok: true, body, crisis: CRISIS_PHRASES.some((p) => text.includes(p)) };
}
