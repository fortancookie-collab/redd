import type { Metadata } from "next";
import Link from "next/link";
import { BarChart3, Globe, MessageCircle, Smartphone } from "lucide-react";
import { getDictionary, getLocale } from "@/i18n/dictionaries";
import { fmt } from "@/i18n/format";
import { getPlans } from "@/lib/data";
import { href, paths } from "@/lib/paths";
import { PlanCards } from "@/components/PlanCards";

export async function generateMetadata(): Promise<Metadata> {
  const dict = await getDictionary();
  return { title: fmt(dict.common.sell), description: dict.sell.heroSubtitle };
}

export default async function SellPage() {
  const locale = await getLocale();
  const dict = await getDictionary();
  const plans = await getPlans();
  const s = dict.sell;

  const benefits = [
    { title: s.b1Title, text: s.b1Text, Icon: Globe },
    { title: s.b2Title, text: s.b2Text, Icon: MessageCircle },
    { title: s.b3Title, text: s.b3Text, Icon: BarChart3 },
    { title: s.b4Title, text: s.b4Text, Icon: Smartphone },
  ];
  const faqs = [
    [s.q1, s.a1],
    [s.q2, s.a2],
    [s.q3, s.a3],
    [s.q4, s.a4],
  ];

  return (
    <div className="space-y-12 pb-8">
      <section className="bg-ink text-white">
        <div className="mx-auto max-w-4xl px-4 py-12 text-center sm:py-20">
          <h1 className="text-3xl font-extrabold leading-tight sm:text-5xl">{s.heroTitle}</h1>
          <p className="mx-auto mt-4 max-w-2xl text-white/75 sm:text-lg">{s.heroSubtitle}</p>
          <Link
            href={href(locale, paths.register)}
            className="mt-8 inline-flex h-12 items-center rounded-full bg-brand-500 px-8 font-semibold text-white hover:bg-brand-600"
          >
            {s.cta}
          </Link>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4">
        <h2 className="text-center text-2xl font-bold">{fmt(s.benefitsTitle)}</h2>
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {benefits.map(({ title, text, Icon }) => (
            <div key={title} className="rounded-2xl bg-white p-5">
              <span className="grid size-11 place-items-center rounded-xl bg-brand-50 text-brand-500">
                <Icon className="size-5" aria-hidden />
              </span>
              <h3 className="mt-3 font-semibold">{title}</h3>
              <p className="mt-1 text-sm text-muted">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="plans" className="mx-auto max-w-5xl scroll-mt-28 px-4">
        <h2 className="text-center text-2xl font-bold">{s.pricingTitle}</h2>
        <p className="mt-2 text-center text-muted">{s.pricingSubtitle}</p>
        <div className="mt-10">
          <PlanCards
            plans={plans}
            dict={dict}
            locale={locale}
            ctaHref={(plan) => `${href(locale, paths.register)}?plan=${plan.id}`}
          />
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-4">
        <h2 className="text-center text-2xl font-bold">{s.faqTitle}</h2>
        <div className="mt-6 space-y-2">
          {faqs.map(([q, a]) => (
            <details key={q} className="group rounded-2xl bg-white p-4 open:shadow-sm">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium">
                {fmt(q)}
                <span className="text-xl text-muted transition group-open:rotate-45">+</span>
              </summary>
              <p className="mt-2 text-sm text-muted">{fmt(a)}</p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
