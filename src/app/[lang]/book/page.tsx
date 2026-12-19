import { connection } from "next/server";
import { notFound } from "next/navigation";
import BookingFlow from "@/components/BookingFlow";
import { listOpenSlots } from "@/lib/booking";
import { isLang, ui } from "@/lib/i18n";
import { getContent } from "@/lib/settings";

// Free times change all the time, so this page always reads fresh data.
export const instant = false;

export default async function BookPage({ params }: PageProps<"/[lang]/book">) {
  await connection(); // always render at request time
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const [slots, c] = await Promise.all([listOpenSlots(), getContent(lang)]);

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="mb-6 text-3xl font-bold text-calm-900">{ui[lang].bookTitle}</h1>
      <BookingFlow
        lang={lang}
        initialSlots={slots.map((s) => ({ id: s.id, startsAt: s.startsAt.toISOString(), durationMin: s.durationMin }))}
        instructions={c.bookingInstructions}
        privacyNotice={c.privacyNotice}
        cancellationNote={c.cancellationNote}
      />
      <p className="mt-6 rounded-xl bg-rose-50 p-4 text-sm text-rose-900">{c.emergencyNotice}</p>
    </div>
  );
}
