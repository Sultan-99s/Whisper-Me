import { notFound } from "next/navigation";
import ChatApp from "@/components/ChatApp";
import { isLang, ui } from "@/lib/i18n";

// Peer chat. The page itself is static; everything live comes from /api/chat.
export default async function ChatPage({ params }: PageProps<"/[lang]/chat">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const t = ui[lang].chat;

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="text-3xl font-bold text-calm-900">{t.title}</h1>
      <p className="mb-6 mt-2 text-slate-600">{t.intro}</p>
      <ChatApp lang={lang} />
    </div>
  );
}
