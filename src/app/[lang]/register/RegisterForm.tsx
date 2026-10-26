"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { CircleCheck } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { formatPen, tr } from "@/i18n/format";
import { useRegisterRequests } from "@/lib/local-store";
import { href, paths } from "@/lib/paths";
import type { Category, Plan, PlanId } from "@/lib/types";

export function RegisterForm({ categories, plans }: { categories: Category[]; plans: Plan[] }) {
  const { locale, dict } = useI18n();
  const params = useSearchParams();
  const [, setRequests] = useRegisterRequests();
  const [done, setDone] = useState(false);
  const a = dict.auth;
  const initialPlan = plans.some((p) => p.id === params.get("plan")) ? (params.get("plan") as PlanId) : "pro";

  if (done) {
    return (
      <div className="py-6 text-center">
        <CircleCheck className="mx-auto size-14 text-success" aria-hidden />
        <p className="mt-4 font-semibold">{a.registerSuccess}</p>
        <Link
          href={href(locale)}
          className="mt-6 inline-flex h-11 items-center rounded-full bg-brand-500 px-6 font-semibold text-white"
        >
          {dict.notFound.back}
        </Link>
      </div>
    );
  }

  const input =
    "mt-1 h-12 w-full rounded-xl border border-line bg-white px-4 outline-none focus:border-brand-400 focus:ring-2 focus:ring-brand-100";

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const d = new FormData(e.currentTarget);
        const get = (k: string) => String(d.get(k) ?? "").trim();
        setRequests((prev) => [
          ...prev,
          {
            id: `r${Date.now()}`,
            storeName: get("storeName"),
            storeNameZh: get("storeNameZh"),
            contactName: get("contactName"),
            city: get("city"),
            whatsapp: get("whatsapp").replace(/\D/g, ""),
            category: get("category"),
            plan: get("plan") as PlanId,
            createdAt: new Date().toISOString(),
          },
        ]);
        setDone(true);
      }}
      className="grid gap-4 sm:grid-cols-2"
    >
      <label className="block text-sm font-medium">
        {a.storeName} *
        <input name="storeName" required className={input} />
      </label>
      <label className="block text-sm font-medium">
        {a.storeNameZh}
        <input name="storeNameZh" lang="zh" className={input} />
      </label>
      <label className="block text-sm font-medium">
        {a.contactName} *
        <input name="contactName" required autoComplete="name" className={input} />
      </label>
      <label className="block text-sm font-medium">
        {a.city} *
        <input name="city" required placeholder="Guangzhou, Yiwu…" className={input} />
      </label>
      <label className="block text-sm font-medium">
        {a.whatsapp} *
        <input
          name="whatsapp"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="+51 987 654 321"
          pattern="[+0-9 ()-]{8,20}"
          required
          className={input}
        />
        <span className="mt-1 block text-xs font-normal text-muted">{a.whatsappHint}</span>
      </label>
      <label className="block text-sm font-medium">
        {a.mainCategory} *
        <select name="category" required className={input}>
          {categories.map((c) => (
            <option key={c.slug} value={c.slug}>
              {tr(c.name, locale)}
            </option>
          ))}
        </select>
      </label>
      <label className="block text-sm font-medium">
        {a.plan} *
        <select name="plan" defaultValue={initialPlan} className={input}>
          {plans.map((p) => (
            <option key={p.id} value={p.id}>
              {dict.plans[p.id]} · {formatPen(p.pricePen, locale)}
              {dict.sell.perMonth}
            </option>
          ))}
        </select>
      </label>
      <button
        type="submit"
        className="h-12 rounded-full bg-brand-500 font-semibold text-white hover:bg-brand-600 sm:col-span-2"
      >
        {a.registerButton}
      </button>
      <p className="text-center text-sm text-muted sm:col-span-2">
        {a.haveAccount}{" "}
        <Link href={href(locale, paths.login)} className="font-semibold text-brand-600 hover:underline">
          {dict.common.login}
        </Link>
      </p>
    </form>
  );
}
