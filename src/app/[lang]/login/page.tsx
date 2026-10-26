import type { Metadata } from "next";
import { getDictionary } from "@/i18n/dictionaries";
import { fmt } from "@/i18n/format";
import { LoginForm } from "./LoginForm";

export async function generateMetadata(): Promise<Metadata> {
  const dict = await getDictionary();
  return { title: dict.common.login };
}

export default async function LoginPage() {
  const dict = await getDictionary();
  return (
    <div className="mx-auto max-w-md px-4 py-8 sm:py-14">
      <div className="rounded-3xl bg-white p-6 shadow-sm sm:p-8">
        <h1 className="text-2xl font-bold">{fmt(dict.auth.loginTitle)}</h1>
        <p className="mb-6 mt-1 text-sm text-muted">{dict.auth.loginSubtitle}</p>
        <LoginForm />
      </div>
    </div>
  );
}
