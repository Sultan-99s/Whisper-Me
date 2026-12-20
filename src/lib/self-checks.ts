// The ten self-checks. Every question and answer is written in both languages, because the
// check shows the other language as a small line under each one.
//
// Instruments and scoring follow the published versions:
//   PHQ-9, GAD-7 (Kroenke, Spitzer, Williams) · PSS-10 (Cohen) · ASRS-v1.1 Part A (WHO)
//   OCI-R (Foa et al.) · PCL-5 (US National Center for PTSD, public domain)
//   Mini-SPIN (Connor, Davidson et al.) · MDQ (Hirschfeld et al.)
//   Copenhagen Burnout Inventory, personal burnout (Kristensen et al.) · SCOFF (Morgan et al.)
// The Bangla wording is our own plain-language translation.

export type Bi = { en: string; bn: string };
export type Tone = "minimal" | "mild" | "moderate" | "modSevere" | "severe" | "negative" | "positive";
export type CheckResult = { score: number; max: number; tone: Tone; label?: Bi; crisis?: boolean };
type Question = { text: Bi; options?: Bi[]; stem?: Bi | null };
export type Check = {
  key: string;
  icon: string;
  instrument: string;
  name: Bi;
  about: Bi;
  stem: Bi;
  options: Bi[];
  questions: Question[];
  evaluate: (answers: number[]) => CheckResult;
};

const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
const q = (en: string, bn: string): Question => ({ text: { en, bn } });

// ---------------------------------------------------------------- answer scales

const FREQ4: Bi[] = [
  { en: "Not at all", bn: "একদমই না" },
  { en: "Several days", bn: "কয়েক দিন" },
  { en: "More than half the days", bn: "অর্ধেকের বেশি দিন" },
  { en: "Nearly every day", bn: "প্রায় প্রতিদিন" },
];
const OFTEN5: Bi[] = [
  { en: "Never", bn: "কখনো না" },
  { en: "Almost never", bn: "প্রায় কখনো না" },
  { en: "Sometimes", bn: "মাঝে মাঝে" },
  { en: "Fairly often", bn: "বেশ প্রায়ই" },
  { en: "Very often", bn: "খুব প্রায়ই" },
];
const ASRS5: Bi[] = [
  { en: "Never", bn: "কখনো না" },
  { en: "Rarely", bn: "কদাচিৎ" },
  { en: "Sometimes", bn: "মাঝে মাঝে" },
  { en: "Often", bn: "প্রায়ই" },
  { en: "Very often", bn: "খুব প্রায়ই" },
];
const DISTRESS5: Bi[] = [
  { en: "Not at all", bn: "একদমই না" },
  { en: "A little", bn: "সামান্য" },
  { en: "Moderately", bn: "মাঝারি" },
  { en: "A lot", bn: "অনেক" },
  { en: "Extremely", bn: "খুবই বেশি" },
];
const BOTHER5: Bi[] = [
  { en: "Not at all", bn: "একদমই না" },
  { en: "A little bit", bn: "সামান্য" },
  { en: "Moderately", bn: "মাঝারি" },
  { en: "Quite a bit", bn: "বেশ অনেক" },
  { en: "Extremely", bn: "খুবই বেশি" },
];
const SPIN5: Bi[] = [
  { en: "Not at all", bn: "একদমই না" },
  { en: "A little bit", bn: "সামান্য" },
  { en: "Somewhat", bn: "কিছুটা" },
  { en: "Very much", bn: "অনেকটা" },
  { en: "Extremely", bn: "খুবই বেশি" },
];
const CBI5: Bi[] = [
  { en: "Never or almost never", bn: "কখনো না বা প্রায় কখনো না" },
  { en: "Seldom", bn: "কদাচিৎ" },
  { en: "Sometimes", bn: "মাঝে মাঝে" },
  { en: "Often", bn: "প্রায়ই" },
  { en: "Always", bn: "সবসময়" },
];
const YES_NO: Bi[] = [
  { en: "No", bn: "না" },
  { en: "Yes", bn: "হ্যাঁ" },
];

// ---------------------------------------------------------------- the checks

const phq9: Check = {
  key: "phq9",
  icon: "heart",
  instrument: "PHQ-9",
  name: { en: "Depression check", bn: "বিষণ্ণতা চেক" },
  about: { en: "Low mood, loss of interest and signs of depression.", bn: "মন খারাপ, আগ্রহ হারানো ও বিষণ্ণতার লক্ষণ।" },
  stem: { en: "Over the last 2 weeks, how often have you been bothered by this?", bn: "গত ২ সপ্তাহে এটি আপনাকে কত ঘন ঘন কষ্ট দিয়েছে?" },
  options: FREQ4,
  questions: [
    q("Little interest or pleasure in doing things", "কোনো কাজে আগ্রহ বা আনন্দ কম পাওয়া"),
    q("Feeling down, depressed or hopeless", "মন খারাপ, বিষণ্ণ বা আশাহীন লাগা"),
    q("Trouble falling or staying asleep, or sleeping too much", "ঘুমাতে বা ঘুম ধরে রাখতে সমস্যা, অথবা খুব বেশি ঘুমানো"),
    q("Feeling tired or having little energy", "ক্লান্ত লাগা বা শরীরে শক্তি কম পাওয়া"),
    q("Poor appetite or overeating", "খিদে কমে যাওয়া বা অতিরিক্ত খাওয়া"),
    q("Feeling bad about yourself, or that you are a failure or have let yourself or your family down", "নিজেকে নিয়ে খারাপ লাগা, নিজেকে ব্যর্থ মনে হওয়া, বা মনে হওয়া যে নিজেকে বা পরিবারকে হতাশ করেছেন"),
    q("Trouble concentrating on things, such as reading or watching TV", "কোনো কিছুতে মনোযোগ দিতে সমস্যা, যেমন পড়া বা টিভি দেখার সময়"),
    q("Moving or speaking so slowly that others could notice, or being so restless that you move around a lot more than usual", "এত ধীরে নড়াচড়া বা কথা বলা যে অন্যরা খেয়াল করতে পারে, অথবা এত অস্থির লাগা যে স্বাভাবিকের চেয়ে অনেক বেশি নড়াচড়া করছেন"),
    q("Thoughts that you would be better off dead, or of hurting yourself in some way", "মনে হওয়া যে মরে গেলেই ভালো হতো, অথবা কোনোভাবে নিজের ক্ষতি করার চিন্তা"),
  ],
  evaluate: (a) => {
    const score = sum(a);
    const tone: Tone = score <= 4 ? "minimal" : score <= 9 ? "mild" : score <= 14 ? "moderate" : score <= 19 ? "modSevere" : "severe";
    return { score, max: 27, tone, crisis: a[8] > 0 };
  },
};

const gad7: Check = {
  key: "gad7",
  icon: "smile",
  instrument: "GAD-7",
  name: { en: "Anxiety check", bn: "উদ্বেগ চেক" },
  about: { en: "Worry, nervousness and signs of anxiety.", bn: "দুশ্চিন্তা, অস্থিরতা ও উদ্বেগের লক্ষণ।" },
  stem: phq9.stem,
  options: FREQ4,
  questions: [
    q("Feeling nervous, anxious or on edge", "নার্ভাস, উদ্বিগ্ন বা অস্থির লাগা"),
    q("Not being able to stop or control worrying", "দুশ্চিন্তা থামাতে বা নিয়ন্ত্রণ করতে না পারা"),
    q("Worrying too much about different things", "নানা বিষয়ে খুব বেশি দুশ্চিন্তা করা"),
    q("Trouble relaxing", "শান্ত হতে বা বিশ্রাম নিতে সমস্যা"),
    q("Being so restless that it is hard to sit still", "এত অস্থির লাগা যে স্থির হয়ে বসে থাকা কঠিন"),
    q("Becoming easily annoyed or irritable", "সহজেই বিরক্ত বা খিটখিটে হয়ে যাওয়া"),
    q("Feeling afraid, as if something awful might happen", "ভয় লাগা, যেন ভয়ংকর কিছু ঘটতে যাচ্ছে"),
  ],
  evaluate: (a) => {
    const score = sum(a);
    const tone: Tone = score <= 4 ? "minimal" : score <= 9 ? "mild" : score <= 14 ? "moderate" : "severe";
    return { score, max: 21, tone };
  },
};

const PSS_REVERSED = new Set([3, 4, 6, 7]); // positively worded items
const pss10: Check = {
  key: "pss10",
  icon: "pulse",
  instrument: "PSS-10",
  name: { en: "Stress check", bn: "মানসিক চাপ চেক" },
  about: { en: "How stressed and overloaded life has felt lately.", bn: "সম্প্রতি জীবন কতটা চাপের ও ভারী মনে হয়েছে।" },
  stem: { en: "In the last month, how often have you…", bn: "গত এক মাসে কত ঘন ঘন আপনি…" },
  options: OFTEN5,
  questions: [
    q("been upset because of something that happened unexpectedly?", "হঠাৎ অপ্রত্যাশিত কিছু ঘটায় মন খারাপ করেছেন?"),
    q("felt that you were unable to control the important things in your life?", "মনে করেছেন যে জীবনের গুরুত্বপূর্ণ বিষয়গুলো নিয়ন্ত্রণ করতে পারছেন না?"),
    q("felt nervous and stressed?", "নার্ভাস ও মানসিক চাপে ছিলেন?"),
    q("felt confident about your ability to handle your personal problems?", "নিজের ব্যক্তিগত সমস্যা সামলানোর ক্ষমতা নিয়ে আত্মবিশ্বাসী ছিলেন?"),
    q("felt that things were going your way?", "মনে করেছেন যে সবকিছু আপনার মতো করে চলছে?"),
    q("found that you could not cope with all the things you had to do?", "দেখেছেন যে যা যা করার ছিল, সব সামলে উঠতে পারছেন না?"),
    q("been able to control irritations in your life?", "জীবনের বিরক্তিকর বিষয়গুলো নিয়ন্ত্রণ করতে পেরেছেন?"),
    q("felt that you were on top of things?", "মনে করেছেন যে সবকিছু আপনার নিয়ন্ত্রণে আছে?"),
    q("been angered because of things that were outside of your control?", "নিয়ন্ত্রণের বাইরের বিষয়ের জন্য রেগে গেছেন?"),
    q("felt difficulties were piling up so high that you could not overcome them?", "মনে করেছেন যে সমস্যা এত জমে গেছে যে আর কাটিয়ে উঠতে পারবেন না?"),
  ],
  evaluate: (a) => {
    const score = sum(a.map((v, i) => (PSS_REVERSED.has(i) ? 4 - v : v)));
    if (score <= 13) return { score, max: 40, tone: "minimal", label: { en: "Low stress", bn: "কম চাপ" } };
    if (score <= 26) return { score, max: 40, tone: "moderate", label: { en: "Moderate stress", bn: "মাঝারি চাপ" } };
    return { score, max: 40, tone: "modSevere", label: { en: "High stress", bn: "অনেক বেশি চাপ" } };
  },
};

const asrs: Check = {
  key: "asrs",
  icon: "bolt",
  instrument: "ASRS-v1.1",
  name: { en: "ADHD check (adults)", bn: "এডিএইচডি চেক (প্রাপ্তবয়স্ক)" },
  about: { en: "Attention, focus, organisation and restlessness.", bn: "মনোযোগ, গুছিয়ে কাজ করা ও অস্থিরতা।" },
  stem: { en: "Over the past 6 months:", bn: "গত ৬ মাসে:" },
  options: ASRS5,
  questions: [
    q("How often do you have trouble wrapping up the final details of a project, once the challenging parts have been done?", "কঠিন অংশগুলো শেষ হওয়ার পর কোনো কাজের শেষ খুঁটিনাটি গুছিয়ে শেষ করতে কত ঘন ঘন সমস্যা হয়?"),
    q("How often do you have difficulty getting things in order when you have to do a task that requires organisation?", "যে কাজে গুছিয়ে পরিকল্পনা করতে হয়, সেখানে সবকিছু সাজাতে কত ঘন ঘন অসুবিধা হয়?"),
    q("How often do you have problems remembering appointments or obligations?", "অ্যাপয়েন্টমেন্ট বা দায়িত্বের কথা মনে রাখতে কত ঘন ঘন সমস্যা হয়?"),
    q("When you have a task that requires a lot of thought, how often do you avoid or delay getting started?", "যে কাজে অনেক চিন্তা করতে হয়, তা শুরু করা কত ঘন ঘন এড়িয়ে যান বা পিছিয়ে দেন?"),
    q("How often do you fidget or squirm with your hands or feet when you have to sit down for a long time?", "অনেকক্ষণ বসে থাকতে হলে কত ঘন ঘন হাত-পা নাড়াচাড়া বা ছটফট করেন?"),
    q("How often do you feel overly active and compelled to do things, like you were driven by a motor?", "কত ঘন ঘন অতিরিক্ত সক্রিয় লাগে, যেন ভেতরে একটা মোটর চলছে আর কিছু না কিছু করতেই হবে?"),
  ],
  evaluate: (a) => {
    // WHO scoring: questions 1-3 count from "Sometimes", questions 4-6 from "Often".
    const score = a.filter((v, i) => v >= (i < 3 ? 2 : 3)).length;
    return { score, max: 6, tone: score >= 4 ? "positive" : "negative" };
  },
};

const ocir: Check = {
  key: "ocir",
  icon: "repeat",
  instrument: "OCI-R",
  name: { en: "OCD check", bn: "ওসিডি চেক" },
  about: { en: "Unwanted thoughts, checking, washing and ordering.", bn: "অনাকাঙ্ক্ষিত চিন্তা, বারবার চেক করা, ধোয়া ও সাজানো।" },
  stem: { en: "In the past month, how much has this distressed or bothered you?", bn: "গত এক মাসে এটি আপনাকে কতটা কষ্ট বা অস্বস্তি দিয়েছে?" },
  options: DISTRESS5,
  questions: [
    q("I have saved up so many things that they get in the way.", "আমি এত জিনিস জমিয়ে রেখেছি যে সেগুলো চলাফেরায় বাধা হয়।"),
    q("I check things more often than necessary.", "আমি প্রয়োজনের চেয়ে বেশিবার জিনিসপত্র চেক করি।"),
    q("I get upset if objects are not arranged properly.", "জিনিসপত্র ঠিকমতো সাজানো না থাকলে আমি অস্থির হয়ে যাই।"),
    q("I feel compelled to count while I am doing things.", "কাজ করার সময় আমার গুনতে হবে বলে মনে হয়।"),
    q("I find it difficult to touch an object when I know it has been touched by strangers or certain people.", "অপরিচিত বা নির্দিষ্ট কেউ ছুঁয়েছে জানলে সেই জিনিস ছুঁতে আমার কষ্ট হয়।"),
    q("I find it difficult to control my own thoughts.", "নিজের চিন্তা নিয়ন্ত্রণ করা আমার জন্য কঠিন।"),
    q("I collect things I don't need.", "আমি অপ্রয়োজনীয় জিনিস সংগ্রহ করি।"),
    q("I repeatedly check doors, windows, drawers, etc.", "আমি বারবার দরজা, জানালা, ড্রয়ার ইত্যাদি চেক করি।"),
    q("I get upset if others change the way I have arranged things.", "আমার সাজানো জিনিস কেউ বদলে দিলে আমি অস্থির হয়ে যাই।"),
    q("I feel I have to repeat certain numbers.", "আমার মনে হয় কিছু নির্দিষ্ট সংখ্যা বারবার বলতে বা ভাবতে হবে।"),
    q("I sometimes have to wash or clean myself simply because I feel contaminated.", "শুধু নোংরা বা দূষিত লাগছে বলেই মাঝে মাঝে আমাকে নিজেকে ধুতে বা পরিষ্কার করতে হয়।"),
    q("I am upset by unpleasant thoughts that come into my mind against my will.", "ইচ্ছার বিরুদ্ধে মাথায় আসা অপ্রীতিকর চিন্তায় আমি কষ্ট পাই।"),
    q("I avoid throwing things away because I am afraid I might need them later.", "পরে লাগতে পারে ভেবে আমি জিনিস ফেলে দিতে পারি না।"),
    q("I repeatedly check gas and water taps and light switches after turning them off.", "বন্ধ করার পরও আমি বারবার গ্যাস, পানির কল ও লাইটের সুইচ চেক করি।"),
    q("I need things to be arranged in a particular way.", "জিনিসপত্র একটা নির্দিষ্ট নিয়মে সাজানো থাকতেই হবে।"),
    q("I feel that there are good and bad numbers.", "আমার মনে হয় কিছু সংখ্যা ভালো আর কিছু খারাপ।"),
    q("I wash my hands more often and longer than necessary.", "আমি প্রয়োজনের চেয়ে বেশিবার ও বেশিক্ষণ ধরে হাত ধুই।"),
    q("I frequently get nasty thoughts and have difficulty in getting rid of them.", "প্রায়ই আমার মাথায় বাজে চিন্তা আসে এবং সেগুলো দূর করতে কষ্ট হয়।"),
  ],
  evaluate: (a) => {
    const score = sum(a);
    return { score, max: 72, tone: score >= 21 ? "positive" : "negative" };
  },
};

const pcl5: Check = {
  key: "pcl5",
  icon: "cloud",
  instrument: "PCL-5",
  name: { en: "Trauma (PTSD) check", bn: "ট্রমা (পিটিএসডি) চেক" },
  about: { en: "How a very stressful or frightening experience still affects you.", bn: "খুব কষ্টের বা ভয়ের কোনো অভিজ্ঞতা এখনো আপনাকে কতটা প্রভাবিত করছে।" },
  stem: {
    en: "Think of a very stressful experience. In the past month, how much were you bothered by:",
    bn: "খুব কষ্টের কোনো অভিজ্ঞতার কথা ভাবুন। গত এক মাসে এটি আপনাকে কতটা কষ্ট দিয়েছে:",
  },
  options: BOTHER5,
  questions: [
    q("Repeated, disturbing and unwanted memories of the stressful experience", "সেই কষ্টের অভিজ্ঞতার বারবার আসা, অস্বস্তিকর ও অনাকাঙ্ক্ষিত স্মৃতি"),
    q("Repeated, disturbing dreams of the stressful experience", "সেই অভিজ্ঞতা নিয়ে বারবার অস্বস্তিকর স্বপ্ন"),
    q("Suddenly feeling or acting as if the stressful experience were happening again", "হঠাৎ এমন লাগা বা আচরণ করা যেন ঘটনাটি আবার ঘটছে"),
    q("Feeling very upset when something reminded you of the stressful experience", "কোনো কিছু সেই অভিজ্ঞতার কথা মনে করিয়ে দিলে খুব কষ্ট পাওয়া"),
    q("Strong physical reactions when reminded of it, such as a pounding heart, trouble breathing or sweating", "মনে পড়লে শরীরে তীব্র প্রতিক্রিয়া, যেমন বুক ধড়ফড়, শ্বাসকষ্ট বা ঘাম"),
    q("Avoiding memories, thoughts or feelings related to the stressful experience", "সেই অভিজ্ঞতা সম্পর্কিত স্মৃতি, চিন্তা বা অনুভূতি এড়িয়ে চলা"),
    q("Avoiding reminders such as people, places, conversations, activities, objects or situations", "মনে করিয়ে দেয় এমন মানুষ, জায়গা, কথা, কাজ, জিনিস বা পরিস্থিতি এড়িয়ে চলা"),
    q("Trouble remembering important parts of the stressful experience", "সেই অভিজ্ঞতার গুরুত্বপূর্ণ অংশ মনে করতে সমস্যা"),
    q("Strong negative beliefs about yourself, other people or the world, such as \"I am bad\" or \"no one can be trusted\"", "নিজেকে, অন্যদের বা পৃথিবীকে নিয়ে তীব্র নেতিবাচক বিশ্বাস, যেমন \"আমি খারাপ\" বা \"কাউকে বিশ্বাস করা যায় না\""),
    q("Blaming yourself or someone else for the stressful experience or what happened after it", "ঘটনাটি বা তার পরে যা হয়েছে, তার জন্য নিজেকে বা অন্য কাউকে দোষ দেওয়া"),
    q("Strong negative feelings such as fear, horror, anger, guilt or shame", "ভয়, আতঙ্ক, রাগ, অপরাধবোধ বা লজ্জার মতো তীব্র নেতিবাচক অনুভূতি"),
    q("Loss of interest in activities that you used to enjoy", "আগে যেসব কাজ ভালো লাগত, সেগুলোতে আগ্রহ হারানো"),
    q("Feeling distant or cut off from other people", "অন্যদের থেকে দূরে বা বিচ্ছিন্ন লাগা"),
    q("Trouble experiencing positive feelings, such as happiness or love for people close to you", "ভালো অনুভূতি টের পেতে সমস্যা, যেমন আনন্দ বা কাছের মানুষের প্রতি ভালোবাসা"),
    q("Irritable behaviour, angry outbursts or acting aggressively", "খিটখিটে আচরণ, হঠাৎ রেগে ফেটে পড়া বা আক্রমণাত্মক হওয়া"),
    q("Taking too many risks or doing things that could cause you harm", "অতিরিক্ত ঝুঁকি নেওয়া বা নিজের ক্ষতি হতে পারে এমন কাজ করা"),
    q("Being \"super alert\", watchful or on guard", "সবসময় অতিরিক্ত সতর্ক বা পাহারায় থাকার মতো লাগা"),
    q("Feeling jumpy or easily startled", "অল্পতেই চমকে ওঠা বা আঁতকে ওঠা"),
    q("Having difficulty concentrating", "মনোযোগ দিতে অসুবিধা"),
    q("Trouble falling or staying asleep", "ঘুমাতে বা ঘুম ধরে রাখতে সমস্যা"),
  ],
  evaluate: (a) => {
    const score = sum(a);
    return { score, max: 80, tone: score >= 33 ? "positive" : "negative" };
  },
};

const minispin: Check = {
  key: "minispin",
  icon: "users",
  instrument: "Mini-SPIN",
  name: { en: "Social anxiety check", bn: "সামাজিক উদ্বেগ চেক" },
  about: { en: "Fear of embarrassment and of being the centre of attention.", bn: "লজ্জা পাওয়ার ভয় ও সবার মনোযোগের কেন্দ্রে থাকার ভয়।" },
  stem: { en: "In the past week, how much has this been true for you?", bn: "গত এক সপ্তাহে এটি আপনার ক্ষেত্রে কতটা সত্যি ছিল?" },
  options: SPIN5,
  questions: [
    q("Fear of embarrassment causes me to avoid doing things or speaking to people.", "লজ্জা পাওয়ার ভয়ে আমি অনেক কিছু করা বা মানুষের সাথে কথা বলা এড়িয়ে যাই।"),
    q("I avoid activities in which I am the centre of attention.", "যেসব কাজে আমি সবার মনোযোগের কেন্দ্রে থাকি, সেগুলো এড়িয়ে চলি।"),
    q("Being embarrassed or looking stupid are among my worst fears.", "লজ্জায় পড়া বা বোকা দেখানো আমার সবচেয়ে বড় ভয়গুলোর একটি।"),
  ],
  evaluate: (a) => {
    const score = sum(a);
    return { score, max: 12, tone: score >= 6 ? "positive" : "negative" };
  },
};

const MDQ_PROBLEM: Bi[] = [
  { en: "No problem", bn: "কোনো সমস্যা হয়নি" },
  { en: "Minor problem", bn: "সামান্য সমস্যা" },
  { en: "Moderate problem", bn: "মাঝারি সমস্যা" },
  { en: "Serious problem", bn: "গুরুতর সমস্যা" },
];
const mdq: Check = {
  key: "mdq",
  icon: "wave",
  instrument: "MDQ",
  name: { en: "Bipolar check", bn: "বাইপোলার চেক" },
  about: { en: "Periods of unusually high energy, mood or activity.", bn: "অস্বাভাবিক বেশি শক্তি, মেজাজ বা কর্মচাঞ্চল্যের সময়।" },
  stem: { en: "Has there ever been a period of time when you were not your usual self and…", bn: "কখনো কি এমন সময় গেছে যখন আপনি স্বাভাবিক ছিলেন না, এবং…" },
  options: YES_NO,
  questions: [
    q("…you felt so good or so hyper that other people thought you were not your normal self, or you got into trouble?", "…এত ভালো বা উত্তেজিত লাগছিল যে অন্যরা ভেবেছে আপনি স্বাভাবিক নেই, অথবা এর কারণে ঝামেলায় পড়েছেন?"),
    q("…you were so irritable that you shouted at people or started fights or arguments?", "…এত খিটখিটে ছিলেন যে মানুষের সাথে চিৎকার করেছেন বা ঝগড়া-তর্ক শুরু করেছেন?"),
    q("…you felt much more self-confident than usual?", "…স্বাভাবিকের চেয়ে অনেক বেশি আত্মবিশ্বাসী লাগছিল?"),
    q("…you got much less sleep than usual and found you didn't really miss it?", "…স্বাভাবিকের চেয়ে অনেক কম ঘুমিয়েছেন, অথচ ঘুমের অভাব টেরই পাননি?"),
    q("…you were much more talkative or spoke much faster than usual?", "…স্বাভাবিকের চেয়ে অনেক বেশি কথা বলেছেন বা অনেক দ্রুত কথা বলেছেন?"),
    q("…thoughts raced through your head or you couldn't slow your mind down?", "…মাথায় চিন্তা দৌড়াচ্ছিল, বা মনকে ধীর করতে পারছিলেন না?"),
    q("…you were so easily distracted that you had trouble concentrating or staying on track?", "…এত সহজে মনোযোগ সরে যাচ্ছিল যে কোনো কিছুতে মন দিতে বা লেগে থাকতে পারছিলেন না?"),
    q("…you had much more energy than usual?", "…স্বাভাবিকের চেয়ে অনেক বেশি শক্তি পাচ্ছিলেন?"),
    q("…you were much more active or did many more things than usual?", "…স্বাভাবিকের চেয়ে অনেক বেশি সক্রিয় ছিলেন বা অনেক বেশি কাজ করছিলেন?"),
    q("…you were much more social or outgoing than usual, for example calling friends in the middle of the night?", "…স্বাভাবিকের চেয়ে অনেক বেশি মিশুক ছিলেন, যেমন মাঝরাতে বন্ধুদের ফোন করেছেন?"),
    q("…you were much more interested in sex than usual?", "…যৌনতার প্রতি স্বাভাবিকের চেয়ে অনেক বেশি আগ্রহী ছিলেন?"),
    q("…you did things that were unusual for you, or that others might have thought were excessive, foolish or risky?", "…এমন কিছু করেছেন যা আপনার জন্য অস্বাভাবিক, বা অন্যরা অতিরিক্ত, বোকামি বা ঝুঁকিপূর্ণ মনে করতে পারে?"),
    q("…spending money got you or your family into trouble?", "…টাকা খরচের কারণে আপনি বা আপনার পরিবার ঝামেলায় পড়েছেন?"),
    {
      text: { en: "Have several of these ever happened during the same period of time?", bn: "এগুলোর কয়েকটি কি কখনো একই সময়ে ঘটেছে?" },
      stem: null,
    },
    {
      text: {
        en: "How much of a problem did any of these cause you, such as trouble with work, family, money or the law, or getting into fights?",
        bn: "এগুলো আপনার জন্য কতটা সমস্যা তৈরি করেছে, যেমন কাজ, পরিবার, টাকা-পয়সা বা আইনি ঝামেলা, কিংবা ঝগড়া-মারামারি?",
      },
      options: MDQ_PROBLEM,
      stem: null,
    },
  ],
  evaluate: (a) => {
    // Positive when 7+ of the 13 happened, several at the same time, causing a moderate or serious problem.
    const score = sum(a.slice(0, 13));
    const positive = score >= 7 && a[13] === 1 && a[14] >= 2;
    return { score, max: 13, tone: positive ? "positive" : "negative" };
  },
};

const cbi: Check = {
  key: "cbi",
  icon: "flame",
  instrument: "CBI",
  name: { en: "Burnout check", bn: "বার্নআউট চেক" },
  about: { en: "Exhaustion from work, study or caring for others.", bn: "কাজ, পড়াশোনা বা অন্যের যত্ন নিতে গিয়ে ক্লান্ত হয়ে পড়া।" },
  stem: { en: "Lately:", bn: "ইদানীং:" },
  options: CBI5,
  questions: [
    q("How often do you feel tired?", "কত ঘন ঘন আপনার ক্লান্ত লাগে?"),
    q("How often are you physically exhausted?", "কত ঘন ঘন আপনি শারীরিকভাবে অবসন্ন থাকেন?"),
    q("How often are you emotionally exhausted?", "কত ঘন ঘন আপনি মানসিকভাবে অবসন্ন থাকেন?"),
    q("How often do you think: \"I can't take it anymore\"?", "কত ঘন ঘন মনে হয়: \"আমি আর পারছি না\"?"),
    q("How often do you feel worn out?", "কত ঘন ঘন নিজেকে নিঃশেষ মনে হয়?"),
    q("How often do you feel weak and likely to get ill?", "কত ঘন ঘন দুর্বল লাগে আর মনে হয় সহজেই অসুস্থ হয়ে পড়বেন?"),
  ],
  evaluate: (a) => {
    const score = Math.round((sum(a) * 25) / a.length); // 0-100, the average of the answers
    if (score < 50) return { score, max: 100, tone: "minimal", label: { en: "Low burnout", bn: "কম বার্নআউট" } };
    if (score < 75) return { score, max: 100, tone: "moderate", label: { en: "Moderate burnout", bn: "মাঝারি বার্নআউট" } };
    if (score < 100) return { score, max: 100, tone: "modSevere", label: { en: "High burnout", bn: "অনেক বেশি বার্নআউট" } };
    return { score, max: 100, tone: "severe", label: { en: "Severe burnout", bn: "তীব্র বার্নআউট" } };
  },
};

const scoff: Check = {
  key: "scoff",
  icon: "leaf",
  instrument: "SCOFF",
  name: { en: "Eating check", bn: "খাদ্যাভ্যাস চেক" },
  about: { en: "Worries about food, weight and eating.", bn: "খাবার, ওজন ও খাওয়া নিয়ে দুশ্চিন্তা।" },
  stem: { en: "Answer for how things are these days:", bn: "এখনকার অবস্থা অনুযায়ী উত্তর দিন:" },
  options: YES_NO,
  questions: [
    q("Do you make yourself sick because you feel uncomfortably full?", "অস্বস্তিকরভাবে পেট ভরা লাগলে আপনি কি ইচ্ছা করে বমি করেন?"),
    q("Do you worry that you have lost control over how much you eat?", "কতটা খাচ্ছেন, তার ওপর নিয়ন্ত্রণ হারিয়ে ফেলেছেন বলে কি দুশ্চিন্তা হয়?"),
    q("Have you recently lost more than 6 kg in a 3-month period?", "সম্প্রতি ৩ মাসের মধ্যে কি ৬ কেজির বেশি ওজন কমেছে?"),
    q("Do you believe yourself to be fat when others say you are too thin?", "অন্যরা আপনাকে খুব রোগা বললেও কি নিজেকে মোটা মনে হয়?"),
    q("Would you say that food dominates your life?", "আপনি কি বলবেন যে খাবার আপনার জীবনকে নিয়ন্ত্রণ করছে?"),
  ],
  evaluate: (a) => {
    const score = sum(a);
    return { score, max: 5, tone: score >= 2 ? "positive" : "negative" };
  },
};

export const CHECKS: Check[] = [phq9, gad7, pss10, cbi, asrs, ocir, pcl5, minispin, mdq, scoff];
