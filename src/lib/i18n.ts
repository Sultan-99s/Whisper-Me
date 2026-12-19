// Website text in English and Bangla.
// `defaultContent` can be changed by the admin in Settings; `ui` is fixed interface text.

export const LANGS = ["bn", "en"] as const;
export type Lang = (typeof LANGS)[number];
export const DEFAULT_LANG: Lang = "bn";

export function isLang(value: unknown): value is Lang {
  return typeof value === "string" && (LANGS as readonly string[]).includes(value);
}

export const CONTENT_KEYS = [
  "heroTitle",
  "heroText",
  "bookingInstructions",
  "privacyNotice",
  "emergencyNotice",
  "cancellationNote",
  "urgentIntro",
  "joinTips",
] as const;
export type ContentKey = (typeof CONTENT_KEYS)[number];
export type Content = Record<ContentKey, string>;

export const CONTENT_LABELS: Record<ContentKey, string> = {
  heroTitle: "Home page title",
  heroText: "Home page introduction",
  bookingInstructions: "Booking instructions",
  privacyNotice: "Privacy notice",
  emergencyNotice: "Emergency disclaimer",
  cancellationNote: "How to cancel",
  urgentIntro: "Urgent request introduction",
  joinTips: "How to join the session anonymously",
};

export const defaultContent: Record<Lang, Content> = {
  en: {
    heroTitle: "Talk to someone, privately.",
    heroText:
      "Whisper-Me offers free, anonymous counseling sessions. You do not need an account, and we never ask for your name, age or gender. Choose a time, confirm your email, and join the session online.",
    bookingInstructions:
      "Choose a date and time that suits you. We will send a 6-digit code to your email to confirm the booking. Each email address can hold one upcoming appointment at a time.",
    privacyNotice:
      "We store only your email address and your appointment time. Your email is used only to send your code, confirmation, meeting link and reminder. We do not share it with anyone. You can ask us to delete your data at any time by email.",
    emergencyNotice:
      "Whisper-Me is not an emergency service. If you or someone else is in immediate danger, call 999 now.",
    cancellationNote:
      "Need to cancel? Email us at {contactEmail} from the same email address you booked with, and include your appointment date and time.",
    urgentIntro:
      "If you need support sooner than the next available slot, tell us briefly why. A counselor will reply by email as soon as possible. This is not an emergency service: in an emergency, call 999.",
    joinTips:
      "Sessions take place on Microsoft Teams. You can join as a guest with any display name and keep your camera off, so your identity stays private.",
  },
  bn: {
    heroTitle: "নিরাপদে, গোপনে কথা বলুন।",
    heroText:
      "Whisper-Me বিনামূল্যে ও পরিচয় গোপন রেখে কাউন্সেলিং সেশন দেয়। কোনো অ্যাকাউন্ট লাগবে না, আর আমরা কখনো আপনার নাম, বয়স বা লিঙ্গ জানতে চাই না। একটি সময় বেছে নিন, ইমেইল নিশ্চিত করুন, তারপর অনলাইনে সেশনে যোগ দিন।",
    bookingInstructions:
      "আপনার সুবিধামতো একটি তারিখ ও সময় বেছে নিন। বুকিং নিশ্চিত করতে আমরা আপনার ইমেইলে একটি ৬ অঙ্কের কোড পাঠাব। একটি ইমেইল দিয়ে একসাথে একটি আসন্ন অ্যাপয়েন্টমেন্ট রাখা যাবে।",
    privacyNotice:
      "আমরা শুধু আপনার ইমেইল ঠিকানা আর অ্যাপয়েন্টমেন্টের সময় সংরক্ষণ করি। ইমেইল শুধু কোড, নিশ্চিতকরণ, মিটিং লিংক ও রিমাইন্ডার পাঠাতে ব্যবহার হয়। আমরা এটি কারও সাথে শেয়ার করি না। যেকোনো সময় ইমেইল করে আপনার তথ্য মুছে ফেলতে বলতে পারেন।",
    emergencyNotice:
      "Whisper-Me কোনো জরুরি সেবা নয়। আপনি বা অন্য কেউ যদি তাৎক্ষণিক বিপদে থাকেন, এখনই ৯৯৯-এ কল করুন।",
    cancellationNote:
      "বাতিল করতে চান? যে ইমেইল দিয়ে বুক করেছেন সেখান থেকে {contactEmail}-এ ইমেইল করুন এবং অ্যাপয়েন্টমেন্টের তারিখ ও সময় লিখুন।",
    urgentIntro:
      "পরবর্তী খালি সময়ের আগেই সহায়তা দরকার হলে সংক্ষেপে কারণটি লিখুন। একজন কাউন্সেলর যত দ্রুত সম্ভব ইমেইলে উত্তর দেবেন। এটি জরুরি সেবা নয়: জরুরি অবস্থায় ৯৯৯-এ কল করুন।",
    joinTips:
      "সেশন হবে Microsoft Teams-এ। আপনি যেকোনো নাম দিয়ে অতিথি হিসেবে যোগ দিতে পারেন এবং ক্যামেরা বন্ধ রাখতে পারেন, ফলে আপনার পরিচয় গোপন থাকবে।",
  },
};

export const ui = {
  en: {
    siteName: "Whisper-Me",
    navHome: "Home",
    navBook: "Book",
    navUrgent: "Urgent request",
    switchLang: "বাংলা",
    bookCta: "Book an appointment",
    urgentCta: "Urgent request",
    howTitle: "How it works",
    howSteps: ["Choose a free time", "Enter your email and the 6-digit code we send", "Join the session online at that time"],
    privacyTitle: "Your privacy",
    emergencyTitle: "In an emergency",
    bookTitle: "Book an appointment",
    stepTime: "Time",
    stepEmail: "Email",
    stepCode: "Confirm",
    chooseDate: "Choose a date",
    chooseTime: "Choose a time",
    noSlots: "There are no open times right now. Please check again later, or send an urgent request if you need help soon.",
    minutes: "min",
    toggleTheme: "Light or dark theme",
    prevMonth: "Previous month",
    nextMonth: "Next month",
    freeCount: "{n} free",
    calendarHint: "Dates in colour have free times. Faded dates are past or fully booked.",
    timesOn: "Free times on {date}",
    selected: "Selected time",
    change: "Change",
    emailLabel: "Your email address",
    emailHelp: "Used only for your code, confirmation, meeting link and reminder.",
    agree: "I have read the privacy notice and understand this is not an emergency service.",
    continue: "Continue",
    sending: "Please wait…",
    holdNotice: "We are holding this time for you. Enter the code before the timer runs out.",
    codeSentTo: "We sent a 6-digit code to",
    codeLabel: "6-digit code",
    verify: "Confirm booking",
    resend: "Send a new code",
    resendIn: "You can request a new code in {s}s",
    timeLeft: "Time left",
    expired: "The time ran out and this slot has been released. Please choose a time again.",
    chooseAgain: "Choose again",
    successTitle: "Your appointment is confirmed",
    successText: "We have emailed you the details. You will get a reminder one hour before the session.",
    linkLater: "The meeting link will be emailed to you before the session.",
    urgentTitle: "Urgent request",
    reasonLabel: "Why is it urgent?",
    reasonHelp: "Keep it short. Do not include your name or other identifying details.",
    submitUrgent: "Send request",
    verifyUrgent: "Confirm and send",
    urgentSuccessTitle: "Your urgent request has been received",
    urgentSuccessText: "A counselor will reply to your email as soon as possible. If you are in danger, call 999 now.",
    backHome: "Back to home",
    errors: {
      invalid_email: "Please enter a valid email address.",
      invalid_reason: "Please write a short reason (up to 1000 characters).",
      slot_taken: "Sorry, someone has just taken this time. Please choose another.",
      slot_unavailable: "This time is no longer available. Please choose another.",
      already_booked: "This email already has an upcoming appointment. To change it, please email us.",
      wrong_code: "That code is not correct. Attempts left: {n}.",
      too_many: "Too many wrong attempts. Please start again.",
      expired: "The time ran out and this slot has been released. Please choose a time again.",
      resend_limit: "You cannot request more codes for this booking. Please start again.",
      resend_wait: "Please wait a moment before requesting another code.",
      rate_limited: "Too many requests. Please wait a while and try again.",
      email_failed: "We could not send the email. Please check the address and try again.",
      not_found: "This request was not found. Please start again.",
      generic: "Something went wrong. Please try again.",
    },
    footerPrivacy: "We store only your email and appointment time.",
    footerEmergency: "Not an emergency service. In an emergency, call 999.",
    adminLink: "Counselor login",
  },
  bn: {
    siteName: "Whisper-Me",
    navHome: "হোম",
    navBook: "বুকিং",
    navUrgent: "জরুরি অনুরোধ",
    switchLang: "English",
    bookCta: "অ্যাপয়েন্টমেন্ট বুক করুন",
    urgentCta: "জরুরি অনুরোধ",
    howTitle: "যেভাবে কাজ করে",
    howSteps: ["একটি খালি সময় বেছে নিন", "ইমেইল দিন এবং আমাদের পাঠানো ৬ অঙ্কের কোড লিখুন", "নির্ধারিত সময়ে অনলাইনে সেশনে যোগ দিন"],
    privacyTitle: "আপনার গোপনীয়তা",
    emergencyTitle: "জরুরি অবস্থায়",
    bookTitle: "অ্যাপয়েন্টমেন্ট বুক করুন",
    stepTime: "সময়",
    stepEmail: "ইমেইল",
    stepCode: "নিশ্চিত করুন",
    chooseDate: "তারিখ বেছে নিন",
    chooseTime: "সময় বেছে নিন",
    noSlots: "এই মুহূর্তে কোনো খালি সময় নেই। পরে আবার দেখুন, অথবা দ্রুত সহায়তা দরকার হলে জরুরি অনুরোধ পাঠান।",
    minutes: "মিনিট",
    toggleTheme: "আলো বা অন্ধকার থিম",
    prevMonth: "আগের মাস",
    nextMonth: "পরের মাস",
    freeCount: "{n}টি খালি",
    calendarHint: "রঙিন তারিখগুলোতে খালি সময় আছে। ঝাপসা তারিখগুলো পেরিয়ে গেছে বা পূর্ণ।",
    timesOn: "{date} তারিখের খালি সময়",
    selected: "নির্বাচিত সময়",
    change: "পরিবর্তন",
    emailLabel: "আপনার ইমেইল ঠিকানা",
    emailHelp: "শুধু কোড, নিশ্চিতকরণ, মিটিং লিংক ও রিমাইন্ডার পাঠাতে ব্যবহার হবে।",
    agree: "আমি গোপনীয়তা নীতি পড়েছি এবং বুঝেছি যে এটি জরুরি সেবা নয়।",
    continue: "এগিয়ে যান",
    sending: "অপেক্ষা করুন…",
    holdNotice: "এই সময়টি আপনার জন্য সংরক্ষিত রাখা হয়েছে। টাইমার শেষ হওয়ার আগে কোডটি লিখুন।",
    codeSentTo: "৬ অঙ্কের কোড পাঠানো হয়েছে",
    codeLabel: "৬ অঙ্কের কোড",
    verify: "বুকিং নিশ্চিত করুন",
    resend: "নতুন কোড পাঠান",
    resendIn: "{s} সেকেন্ড পর নতুন কোড চাইতে পারবেন",
    timeLeft: "বাকি সময়",
    expired: "সময় শেষ হয়ে গেছে এবং সময়টি আবার খালি করা হয়েছে। অনুগ্রহ করে আবার সময় বেছে নিন।",
    chooseAgain: "আবার বেছে নিন",
    successTitle: "আপনার অ্যাপয়েন্টমেন্ট নিশ্চিত হয়েছে",
    successText: "বিস্তারিত আপনার ইমেইলে পাঠানো হয়েছে। সেশনের এক ঘণ্টা আগে একটি রিমাইন্ডার পাবেন।",
    linkLater: "সেশনের আগে মিটিং লিংক আপনার ইমেইলে পাঠানো হবে।",
    urgentTitle: "জরুরি অনুরোধ",
    reasonLabel: "কেন জরুরি?",
    reasonHelp: "সংক্ষেপে লিখুন। আপনার নাম বা পরিচয় প্রকাশ করে এমন তথ্য দেবেন না।",
    submitUrgent: "অনুরোধ পাঠান",
    verifyUrgent: "নিশ্চিত করে পাঠান",
    urgentSuccessTitle: "আপনার জরুরি অনুরোধ পাওয়া গেছে",
    urgentSuccessText: "একজন কাউন্সেলর যত দ্রুত সম্ভব আপনার ইমেইলে উত্তর দেবেন। বিপদে থাকলে এখনই ৯৯৯-এ কল করুন।",
    backHome: "হোমে ফিরে যান",
    errors: {
      invalid_email: "অনুগ্রহ করে একটি সঠিক ইমেইল ঠিকানা লিখুন।",
      invalid_reason: "অনুগ্রহ করে সংক্ষেপে কারণ লিখুন (সর্বোচ্চ ১০০০ অক্ষর)।",
      slot_taken: "দুঃখিত, এইমাত্র অন্য কেউ সময়টি নিয়েছেন। অন্য একটি সময় বেছে নিন।",
      slot_unavailable: "এই সময়টি আর খালি নেই। অন্য একটি সময় বেছে নিন।",
      already_booked: "এই ইমেইলে ইতিমধ্যে একটি আসন্ন অ্যাপয়েন্টমেন্ট আছে। পরিবর্তন করতে আমাদের ইমেইল করুন।",
      wrong_code: "কোডটি সঠিক নয়। বাকি চেষ্টা: {n}।",
      too_many: "অনেকবার ভুল কোড দেওয়া হয়েছে। অনুগ্রহ করে আবার শুরু করুন।",
      expired: "সময় শেষ হয়ে গেছে এবং সময়টি আবার খালি করা হয়েছে। অনুগ্রহ করে আবার সময় বেছে নিন।",
      resend_limit: "এই বুকিংয়ের জন্য আর কোড পাঠানো যাবে না। অনুগ্রহ করে আবার শুরু করুন।",
      resend_wait: "আরেকটি কোড চাওয়ার আগে একটু অপেক্ষা করুন।",
      rate_limited: "অনেক বেশি অনুরোধ এসেছে। কিছুক্ষণ পর আবার চেষ্টা করুন।",
      email_failed: "ইমেইল পাঠানো যায়নি। ঠিকানাটি দেখে আবার চেষ্টা করুন।",
      not_found: "অনুরোধটি পাওয়া যায়নি। অনুগ্রহ করে আবার শুরু করুন।",
      generic: "কিছু একটা সমস্যা হয়েছে। আবার চেষ্টা করুন।",
    },
    footerPrivacy: "আমরা শুধু আপনার ইমেইল ও অ্যাপয়েন্টমেন্টের সময় সংরক্ষণ করি।",
    footerEmergency: "এটি জরুরি সেবা নয়। জরুরি অবস্থায় ৯৯৯-এ কল করুন।",
    adminLink: "কাউন্সেলর লগইন",
  },
} as const;

export type UiText = (typeof ui)[Lang];
export type ErrorCode = keyof UiText["errors"];

export function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, key) => String(values[key] ?? `{${key}}`));
}
