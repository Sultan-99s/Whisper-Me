import "server-only";
import nodemailer, { type Transporter } from "nodemailer";
import { env } from "./env";
import type { Lang } from "./i18n";
import { formatDate, formatTime } from "./time";

type Mail = { to: string; subject: string; text: string; html: string; ics?: string };

let transporter: Transporter | null = null;

/**
 * Sends through the platform's Gmail account (free, about 500 emails a day).
 * Without SMTP_PASS (local development) the email is printed to the terminal instead.
 */
export async function sendMail(mail: Mail): Promise<void> {
  if (!env.smtpPass) {
    console.log(`\n[DEV EMAIL] to=${mail.to}\nsubject: ${mail.subject}\n${mail.text}\n[/DEV EMAIL]\n`);
    return;
  }
  transporter ??= nodemailer.createTransport({
    service: "gmail",
    auth: { user: env.smtpUser, pass: env.smtpPass },
  });
  await transporter.sendMail({
    from: { name: "Whisper-Me", address: env.smtpUser },
    to: mail.to,
    subject: mail.subject,
    text: mail.text,
    html: mail.html,
    icalEvent: mail.ics
      ? {
          filename: "whisper-me-session.ics",
          method: mail.ics.includes("METHOD:CANCEL") ? "CANCEL" : "PUBLISH",
          content: mail.ics,
        }
      : undefined,
  });
}

// ---------------------------------------------------------------- layout

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

type Block = string | { code: string } | { button: { label: string; url: string } } | { box: string[] };

function build(subject: string, blocks: Block[]): Omit<Mail, "to" | "ics"> {
  const text: string[] = [];
  const html: string[] = [];
  for (const b of blocks) {
    if (typeof b === "string") {
      text.push(b);
      html.push(`<p style="margin:0 0 14px;line-height:1.6">${esc(b).replace(/\n/g, "<br>")}</p>`);
    } else if ("code" in b) {
      text.push(b.code);
      html.push(
        `<p style="margin:8px 0 18px;font-size:30px;letter-spacing:8px;font-weight:700;color:#1d4ed8">${esc(b.code)}</p>`,
      );
    } else if ("button" in b) {
      text.push(`${b.button.label}: ${b.button.url}`);
      html.push(
        `<p style="margin:8px 0 18px"><a href="${esc(b.button.url)}" style="background:#1d4ed8;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none;display:inline-block">${esc(b.button.label)}</a><br><span style="font-size:12px;color:#64748b">${esc(b.button.url)}</span></p>`,
      );
    } else {
      text.push(b.box.join("\n"));
      html.push(
        `<div style="background:#eff6ff;border:1px solid #dbeafe;border-radius:10px;padding:12px 16px;margin:0 0 16px">${b.box.map((l) => `<div style="line-height:1.7">${esc(l)}</div>`).join("")}</div>`,
      );
    }
  }
  return {
    subject,
    text: text.join("\n\n") + "\n\n— Whisper-Me",
    html: `<div style="font-family:Arial,'Noto Sans Bengali',sans-serif;max-width:560px;margin:0 auto;padding:24px;color:#1e293b"><h2 style="color:#1d4ed8;margin:0 0 18px">Whisper-Me</h2>${html.join("")}<p style="margin-top:24px;font-size:12px;color:#64748b">Whisper-Me · Anonymous counseling · বেনামি কাউন্সেলিং</p></div>`,
  };
}

// ---------------------------------------------------------------- templates

type Appt = { startsAt: Date; durationMin: number };

function when(a: Appt, lang: Lang): string[] {
  return lang === "bn"
    ? [`তারিখ: ${formatDate(a.startsAt, lang)}`, `সময়: ${formatTime(a.startsAt, lang)} (বাংলাদেশ সময়)`, `সময়কাল: ${a.durationMin} মিনিট`]
    : [`Date: ${formatDate(a.startsAt, lang)}`, `Time: ${formatTime(a.startsAt, lang)} (Bangladesh time)`, `Length: ${a.durationMin} minutes`];
}

const emergency = (lang: Lang) =>
  lang === "bn"
    ? "Whisper-Me কোনো জরুরি সেবা নয়। জরুরি অবস্থায় ৯৯৯-এ কল করুন।"
    : "Whisper-Me is not an emergency service. In an emergency, call 999.";

export const emails = {
  feedbackInvite(lang: Lang, url: string) {
    return lang === "bn"
      ? build("আপনার সেশন কেমন ছিল?", [
          "Whisper-Me-এ কথা বলার জন্য ধন্যবাদ। আপনি চাইলে দুই লাইনে জানাতে পারেন, সেশনটি আপনাকে কীভাবে সাহায্য করেছে।",
          "আপনার লেখা সম্পূর্ণ পরিচয়হীন থাকবে। আপনার নাম বা ইমেইল কোথাও দেখানো হবে না। আমরা পড়ে দেখার পর এটি ওয়েবসাইটে দেখানো হতে পারে, যাতে অন্যরা সাহস পায়।",
          { button: { label: "পরিচয়হীন মতামত লিখুন", url } },
          "না লিখতে চাইলে এই ইমেইলটি উপেক্ষা করুন। লিংকটি ৩০ দিন কাজ করবে এবং একবারই ব্যবহার করা যাবে।",
          emergency(lang),
        ])
      : build("How was your session?", [
          "Thank you for talking to Whisper-Me. If you like, tell us in a line or two how the session helped you.",
          "Your note stays completely anonymous. Your name and email are never shown. After we read it, it may appear on the website to give others the courage to reach out.",
          { button: { label: "Write anonymous feedback", url } },
          "If you would rather not, just ignore this email. The link works for 30 days and can be used once.",
          emergency(lang),
        ]);
  },

  bookingCode(lang: Lang, code: string, a: Appt, holdMinutes: number) {
    return lang === "bn"
      ? build(`আপনার Whisper-Me কোড: ${code}`, [
          "আপনার বুকিং নিশ্চিত করতে এই কোডটি লিখুন:",
          { code },
          { box: when(a, lang) },
          `সময়টি ${holdMinutes} মিনিটের জন্য সংরক্ষিত আছে। আপনি বুকিং না করে থাকলে এই ইমেইলটি উপেক্ষা করুন।`,
        ])
      : build(`Your Whisper-Me code: ${code}`, [
          "Enter this code to confirm your booking:",
          { code },
          { box: when(a, lang) },
          `This time is held for ${holdMinutes} minutes. If you did not request a booking, you can ignore this email.`,
        ]);
  },

  urgentCode(lang: Lang, code: string) {
    return lang === "bn"
      ? build(`আপনার Whisper-Me কোড: ${code}`, [
          "আপনার জরুরি অনুরোধ পাঠাতে এই কোডটি লিখুন:",
          { code },
          "আপনি অনুরোধ না করে থাকলে এই ইমেইলটি উপেক্ষা করুন।",
          emergency(lang),
        ])
      : build(`Your Whisper-Me code: ${code}`, [
          "Enter this code to send your urgent request:",
          { code },
          "If you did not make this request, you can ignore this email.",
          emergency(lang),
        ]);
  },

  confirmed(lang: Lang, a: Appt, link: string | null, joinTips: string, cancellationNote: string) {
    return lang === "bn"
      ? build("আপনার Whisper-Me অ্যাপয়েন্টমেন্ট নিশ্চিত হয়েছে", [
          "আপনার অ্যাপয়েন্টমেন্ট নিশ্চিত হয়েছে।",
          { box: when(a, lang) },
          link ? { button: { label: "সেশনে যোগ দিন", url: link } } : "সেশনের আগে মিটিং লিংক এই ইমেইলে পাঠানো হবে।",
          joinTips,
          "সংযুক্ত ক্যালেন্ডার ফাইলটি খুলে সময়টি আপনার ক্যালেন্ডারে যোগ করতে পারেন। সেশনের এক ঘণ্টা আগে একটি রিমাইন্ডার পাবেন।",
          cancellationNote,
          emergency(lang),
        ])
      : build("Your Whisper-Me appointment is confirmed", [
          "Your appointment is confirmed.",
          { box: when(a, lang) },
          link ? { button: { label: "Join the session", url: link } } : "The meeting link will be sent to this email before the session.",
          joinTips,
          "Open the attached calendar file to add the session to your calendar. You will get a reminder one hour before.",
          cancellationNote,
          emergency(lang),
        ]);
  },

  meetingLink(lang: Lang, a: Appt, link: string, joinTips: string) {
    return lang === "bn"
      ? build("আপনার Whisper-Me সেশনের মিটিং লিংক", [
          "আপনার সেশনের মিটিং লিংক:",
          { button: { label: "সেশনে যোগ দিন", url: link } },
          { box: when(a, lang) },
          joinTips,
        ])
      : build("Meeting link for your Whisper-Me session", [
          "Here is the meeting link for your session:",
          { button: { label: "Join the session", url: link } },
          { box: when(a, lang) },
          joinTips,
        ]);
  },

  reminder(lang: Lang, a: Appt, link: string | null, joinTips: string) {
    return lang === "bn"
      ? build("রিমাইন্ডার: আপনার Whisper-Me সেশন শীঘ্রই শুরু হবে", [
          "আপনার সেশন শীঘ্রই শুরু হবে।",
          { box: when(a, lang) },
          link ? { button: { label: "সেশনে যোগ দিন", url: link } } : "মিটিং লিংক শীঘ্রই পাঠানো হবে।",
          joinTips,
        ])
      : build("Reminder: your Whisper-Me session starts soon", [
          "Your session starts soon.",
          { box: when(a, lang) },
          link ? { button: { label: "Join the session", url: link } } : "The meeting link will be sent shortly.",
          joinTips,
        ]);
  },

  rescheduled(lang: Lang, a: Appt, link: string | null) {
    return lang === "bn"
      ? build("আপনার Whisper-Me অ্যাপয়েন্টমেন্টের সময় পরিবর্তন হয়েছে", [
          "আপনার অ্যাপয়েন্টমেন্টের নতুন সময়:",
          { box: when(a, lang) },
          link ? { button: { label: "সেশনে যোগ দিন", url: link } } : "সেশনের আগে মিটিং লিংক পাঠানো হবে।",
          "সংযুক্ত ক্যালেন্ডার ফাইলটি আগের সময়টি হালনাগাদ করবে।",
        ])
      : build("Your Whisper-Me appointment has been moved", [
          "Your appointment has a new time:",
          { box: when(a, lang) },
          link ? { button: { label: "Join the session", url: link } } : "The meeting link will be sent before the session.",
          "The attached calendar file updates the previous entry.",
        ]);
  },

  cancelled(lang: Lang, a: Appt, note: string) {
    return lang === "bn"
      ? build("আপনার Whisper-Me অ্যাপয়েন্টমেন্ট বাতিল হয়েছে", [
          "নিচের অ্যাপয়েন্টমেন্টটি বাতিল করা হয়েছে:",
          { box: when(a, lang) },
          ...(note ? [note] : []),
          "চাইলে ওয়েবসাইট থেকে নতুন সময় বুক করতে পারেন।",
        ])
      : build("Your Whisper-Me appointment has been cancelled", [
          "The following appointment has been cancelled:",
          { box: when(a, lang) },
          ...(note ? [note] : []),
          "You are welcome to book a new time on the website.",
        ]);
  },

  urgentReceived(lang: Lang) {
    return lang === "bn"
      ? build("আপনার জরুরি অনুরোধ পাওয়া গেছে", [
          "আপনার জরুরি অনুরোধ আমরা পেয়েছি। একজন কাউন্সেলর যত দ্রুত সম্ভব এই ইমেইলে উত্তর দেবেন।",
          emergency(lang),
        ])
      : build("We received your urgent request", [
          "We have received your urgent request. A counselor will reply to this email as soon as possible.",
          emergency(lang),
        ]);
  },

  urgentApproved(lang: Lang) {
    return lang === "bn"
      ? build("আপনার জরুরি অনুরোধ গ্রহণ করা হয়েছে", [
          "আপনার জরুরি অনুরোধ গ্রহণ করা হয়েছে। একজন কাউন্সেলর শীঘ্রই সেশনের সময় ও মিটিং লিংক নিয়ে যোগাযোগ করবেন।",
          emergency(lang),
        ])
      : build("Your urgent request has been accepted", [
          "Your urgent request has been accepted. A counselor will contact you shortly with a session time and meeting link.",
          emergency(lang),
        ]);
  },

  urgentReply(lang: Lang, message: string) {
    return lang === "bn"
      ? build("আপনার জরুরি অনুরোধের উত্তর", [message, emergency(lang)])
      : build("Reply to your urgent request", [message, emergency(lang)]);
  },

  adminNewUrgent(dashboardUrl: string) {
    return build("New urgent request on Whisper-Me", [
      "A new urgent request has been verified and is waiting in the dashboard.",
      { button: { label: "Open dashboard", url: dashboardUrl } },
    ]);
  },

  adminNewBooking(a: Appt, dashboardUrl: string) {
    return build("New appointment on Whisper-Me", [
      "A new appointment has been confirmed.",
      { box: when(a, "en") },
      { button: { label: "Open dashboard", url: dashboardUrl } },
    ]);
  },
};
