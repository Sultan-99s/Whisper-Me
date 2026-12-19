import { notFound } from "next/navigation";
import ChatApp from "@/components/ChatApp";
import Icon from "@/components/Icons";
import { isLang, ui } from "@/lib/i18n";

// Talk to a stranger. The page itself is static; everything live comes from /api/chat.
export default async function ChatPage({ params }: PageProps<"/[lang]/chat">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const t = ui[lang].chat;

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <div className="mb-8 flex items-start gap-4">
        <span className="hidden h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-linear-to-br from-ocean-500 to-ocean-700 text-white shadow-lg shadow-ocean-600/25 sm:flex">
          <Icon name="chat" className="h-7 w-7" />
        </span>
        <div>
          <span className="inline-block rounded-full bg-ocean-50 px-3 py-1 text-xs font-medium text-ocean-800 ring-1 ring-ocean-200">{t.badge}</span>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-ocean-900 sm:text-4xl">{t.title}</h1>
          <p className="mt-2 max-w-2xl text-slate-600">{t.intro}</p>
        </div>
      </div>
      <ChatApp lang={lang} />
    </div>
  );
}
