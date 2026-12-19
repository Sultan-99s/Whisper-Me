import { connection } from "next/server";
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
          <img src="/icon.svg" alt="" className="mx-auto h-12 w-12" />
          <h1 className="mt-3 text-xl font-semibold text-calm-900">Whisper-Me admin</h1>
        </div>
        <LoginForm />
      </div>
    </div>
  );
}
