"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ShieldCheck, Store } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { fmt } from "@/i18n/format";
import { DEMO_STORE_ID } from "@/lib/demo";
import { useSession } from "@/lib/local-store";
import { href, paths } from "@/lib/paths";

export function LoginForm() {
  const { locale, dict } = useI18n();
  const router = useRouter();
  const [, setSession] = useSession();
  const [notice, setNotice] = useState(false);
  const a = dict.auth;

  const enterAs = (role: "merchant" | "admin") => {
    setSession(role === "merchant" ? { role, storeId: DEMO_STORE_ID } : { role });
    router.push(href(locale, role === "merchant" ? paths.dashboard : paths.admin));
  };

  const input =
    "mt-1 h-12 w-full rounded-xl border border-line bg-white px-4 outline-none focus:border-brand-400 focus:ring-2 focus:ring-brand-100";

  return (
    <div className="space-y-6">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setNotice(true);
        }}
        className="space-y-4"
      >
        <label className="block text-sm font-medium">
          {a.email}
          <input type="email" name="email" required autoComplete="email" className={input} />
        </label>
        <label className="block text-sm font-medium">
          {a.password}
          <input type="password" name="password" required autoComplete="current-password" className={input} />
        </label>
        {notice && (
          <p role="status" className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
            {a.demoNote}
          </p>
        )}
        <button type="submit" className="h-12 w-full rounded-full bg-brand-500 font-semibold text-white hover:bg-brand-600">
          {a.loginButton}
        </button>
      </form>

      <div className="rounded-2xl border border-dashed border-brand-200 bg-brand-50/60 p-4">
        <p className="text-sm font-semibold text-brand-700">{a.demoTitle}</p>
        <div className="mt-3 grid gap-2">
          <button
            type="button"
            onClick={() => enterAs("merchant")}
            className="flex h-12 items-center justify-center gap-2 rounded-full bg-white font-semibold ring-1 ring-line hover:ring-brand-400"
          >
            <Store className="size-5 text-brand-500" aria-hidden />
            {a.demoMerchant}
          </button>
          <button
            type="button"
            onClick={() => enterAs("admin")}
            className="flex h-12 items-center justify-center gap-2 rounded-full bg-white font-semibold ring-1 ring-line hover:ring-brand-400"
          >
            <ShieldCheck className="size-5 text-brand-500" aria-hidden />
            {a.demoAdmin}
          </button>
        </div>
      </div>

      <p className="text-center text-sm text-muted">
        {a.noAccount}{" "}
        <Link href={href(locale, paths.register)} className="font-semibold text-brand-600 hover:underline">
          {fmt(a.registerLink)}
        </Link>
      </p>
    </div>
  );
}
