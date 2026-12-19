import { connection } from "next/server";
import { brandGradient } from "@/components/Brand";
import { redirect } from "next/navigation";
import LoginForm from "./LoginForm";
import { isAdmin } from "@/lib/auth";

export const instant = false;

export default async function LoginPage() {
  await connection(); // always render at request time
  if (await isAdmin()) redirect("/admin");
  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-2xl bg-surface p-8 shadow-sm ring-1 ring-slate-200">
        <div className="mb-6 text-center">
          <img src="/logo.png" alt="" width={96} height={96} className="mx-auto h-24 w-24 rounded-full shadow-lg shadow-pink-500/15 ring-1 ring-slate-200/70" />
          <h1 className="mt-4 font-brand text-2xl font-extrabold tracking-tight"><span className={brandGradient}>Whisper Me</span> <span className="text-slate-400">admin</span></h1>
        </div>
        <LoginForm />
      </div>
    </div>
  );
}
