import type { Metadata } from "next";
import { Suspense } from "react";
import { getDictionary } from "@/i18n/dictionaries";
import { fmt } from "@/i18n/format";
import { getCategories, getPlans } from "@/lib/data";
import { RegisterForm } from "./RegisterForm";

export async function generateMetadata(): Promise<Metadata> {
  const dict = await getDictionary();
  return { title: fmt(dict.auth.registerTitle) };
}

export default async function RegisterPage() {
  const dict = await getDictionary();
  const [categories, plans] = await Promise.all([getCategories(), getPlans()]);
  return (
    <div className="mx-auto max-w-2xl px-4 py-8 sm:py-14">
      <div className="rounded-3xl bg-white p-6 shadow-sm sm:p-8">
        <h1 className="text-2xl font-bold">{fmt(dict.auth.registerTitle)}</h1>
        <p className="mb-6 mt-1 text-sm text-muted">{dict.auth.registerSubtitle}</p>
        <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-surface" />}>
          <RegisterForm categories={categories} plans={plans} />
        </Suspense>
      </div>
    </div>
  );
}
