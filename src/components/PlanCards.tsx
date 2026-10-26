import Link from "next/link";
import { Check } from "lucide-react";
import type { Locale } from "@/config/site";
import type { Dictionary } from "@/i18n/dictionaries";
import { formatPen } from "@/i18n/format";
import { LocalPrice } from "./Currency";
import { planFeatures } from "@/lib/plan-features";
import type { Plan } from "@/lib/types";

export function PlanCards({
  plans,
  dict,
  locale,
  ctaHref,
}: {
  plans: Plan[];
  dict: Dictionary;
  locale: Locale;
  ctaHref: (plan: Plan) => string;
}) {
  return (
    <div className="grid gap-4 md:grid-cols-3">
      {plans.map((plan) => (
        <div
          key={plan.id}
          className={`relative flex flex-col rounded-3xl bg-white p-6 ${
            plan.highlight ? "ring-2 ring-brand-500 md:-translate-y-2 md:shadow-xl" : "ring-1 ring-line"
          }`}
        >
          {plan.highlight && (
            <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-brand-500 px-3 py-1 text-xs font-bold text-white">
              {dict.sell.popular}
            </span>
          )}
          <h3 className="text-lg font-bold">{dict.plans[plan.id]}</h3>
          <p className="mt-2">
            <span className="text-4xl font-extrabold">{formatPen(plan.pricePen, locale)}</span>
            <span className="text-muted">{dict.sell.perMonth}</span>
          </p>
          <LocalPrice pen={plan.pricePen} className="block text-sm text-muted" />
          <ul className="mt-5 flex-1 space-y-2.5 text-sm">
            {planFeatures(plan, dict).map((f) => (
              <li key={f} className="flex gap-2">
                <Check className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
                {f}
              </li>
            ))}
          </ul>
          <Link
            href={ctaHref(plan)}
            className={`mt-6 flex h-12 items-center justify-center rounded-full font-semibold ${
              plan.highlight ? "bg-brand-500 text-white hover:bg-brand-600" : "bg-surface text-ink hover:bg-line"
            }`}
          >
            {dict.sell.choose}
          </Link>
        </div>
      ))}
    </div>
  );
}
