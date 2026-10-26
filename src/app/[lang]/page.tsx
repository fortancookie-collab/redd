import Image from "next/image";
import Link from "next/link";
import { ArrowRight, MessageCircle, Search, Store as StoreIcon } from "lucide-react";
import { getDictionary, getLocale } from "@/i18n/dictionaries";
import { fmt, tr } from "@/i18n/format";
import {
  getCategories,
  getFeaturedProducts,
  getNewProducts,
  getStoreProductCount,
  getStores,
  getStoresMap,
} from "@/lib/data";
import { href, paths } from "@/lib/paths";
import { CategoryIcon } from "@/components/CategoryIcon";
import { ProductCard, ProductGrid } from "@/components/ProductCard";
import { Section } from "@/components/Section";
import { StoreCard } from "@/components/StoreCard";
import { WhatsappIcon } from "@/components/WhatsappIcon";

export default async function HomePage() {
  const locale = await getLocale();
  const dict = await getDictionary();
  const [categories, featured, fresh, stores, storesMap] = await Promise.all([
    getCategories(),
    getFeaturedProducts(10),
    getNewProducts(10),
    getStores(),
    getStoresMap(),
  ]);
  const topStores = stores.slice(0, 6);
  const counts = await Promise.all(topStores.map((s) => getStoreProductCount(s.id)));
  const h = dict.home;

  return (
    <div className="space-y-8 pb-4 sm:space-y-10">
      {/* Portada */}
      <section className="mx-auto max-w-7xl px-4 pt-4">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-500 via-brand-400 to-amber-400 px-5 py-7 text-white sm:px-10 sm:py-12">
          <div className="relative z-10 max-w-xl">
            <p className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-semibold backdrop-blur">
              <WhatsappIcon className="size-4" />
              {dict.common.tagline}
            </p>
            <h1 className="text-2xl font-extrabold leading-tight sm:text-4xl lg:text-5xl">{h.heroTitle}</h1>
            <p className="mt-3 text-sm text-white/90 sm:text-lg">{h.heroSubtitle}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href={href(locale, paths.search)}
                className="inline-flex h-12 items-center gap-2 rounded-full bg-white px-6 font-semibold text-brand-600 shadow-lg hover:bg-brand-50"
              >
                <Search className="size-5" aria-hidden />
                {h.heroCta}
              </Link>
              <Link
                href={href(locale, paths.sell)}
                className="inline-flex h-12 items-center gap-2 rounded-full border-2 border-white/70 px-6 font-semibold text-white hover:bg-white/10"
              >
                <StoreIcon className="size-5" aria-hidden />
                {h.heroCtaSell}
              </Link>
            </div>
          </div>
          {/* Collage de productos (solo pantallas grandes) */}
          <div className="absolute inset-y-6 right-6 hidden w-[38%] grid-cols-2 gap-3 lg:grid">
            {featured.slice(0, 4).map((p, i) => (
              <Link
                key={p.id}
                href={href(locale, paths.product(p.id))}
                className={`relative overflow-hidden rounded-2xl border-4 border-white/40 shadow-xl ${
                  i % 2 ? "translate-y-6" : ""
                }`}
              >
                <Image src={p.images[0]} alt={tr(p.title, locale)} fill sizes="240px" className="object-cover" priority />
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Categorías */}
      <Section title={h.browseCategories}>
        <ul className="grid grid-cols-5 gap-y-4 rounded-2xl bg-white p-3 sm:p-5 lg:grid-cols-10">
          {categories.map((c) => (
            <li key={c.slug}>
              <Link
                href={href(locale, paths.category(c.slug))}
                className="group flex flex-col items-center gap-1.5 text-center"
              >
                <span className="grid size-12 place-items-center rounded-2xl bg-brand-50 text-brand-500 transition group-hover:bg-brand-500 group-hover:text-white sm:size-14">
                  <CategoryIcon name={c.icon} className="size-6" />
                </span>
                <span className="line-clamp-2 text-[11px] leading-tight text-ink sm:text-xs">{tr(c.name, locale)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </Section>

      {/* Aviso: no se vende */}
      <div className="mx-auto max-w-7xl px-4">
        <p className="flex items-start gap-3 rounded-2xl border border-success/30 bg-success/5 p-4 text-sm text-ink">
          <MessageCircle className="mt-0.5 size-5 shrink-0 text-success" aria-hidden />
          {fmt(h.noSalesNote)}
        </p>
      </div>

      <Section title={h.featured} action={{ label: dict.common.seeAll, href: href(locale, paths.search) }}>
        <ProductGrid>
          {featured.map((p, i) => (
            <ProductCard
              key={p.id}
              product={p}
              store={storesMap[p.storeId] ?? null}
              locale={locale}
              labels={dict.common}
              priority={i < 4}
            />
          ))}
        </ProductGrid>
      </Section>

      <Section title={h.topStores} action={{ label: dict.common.seeAll, href: href(locale, paths.stores) }}>
        <div className="no-scrollbar -mx-4 flex snap-x gap-3 overflow-x-auto px-4 md:mx-0 md:grid md:grid-cols-2 md:overflow-visible md:px-0 lg:grid-cols-3">
          {topStores.map((s, i) => (
            <div key={s.id} className="w-[85%] shrink-0 snap-start sm:w-[45%] md:w-auto">
              <StoreCard store={s} locale={locale} common={dict.common} productCount={counts[i]} />
            </div>
          ))}
        </div>
      </Section>

      <Section
        title={h.newArrivals}
        action={{ label: dict.common.seeAll, href: `${href(locale, paths.search)}?sort=newest` }}
      >
        <ProductGrid>
          {fresh.map((p) => (
            <ProductCard key={p.id} product={p} store={storesMap[p.storeId] ?? null} locale={locale} labels={dict.common} />
          ))}
        </ProductGrid>
      </Section>

      {/* Cómo funciona */}
      <Section title={h.howTitle}>
        <div className="grid gap-3 sm:grid-cols-3">
          {[
            { n: 1, title: h.step1Title, text: h.step1Text, Icon: Search },
            { n: 2, title: h.step2Title, text: h.step2Text, Icon: StoreIcon },
            { n: 3, title: h.step3Title, text: h.step3Text, Icon: MessageCircle },
          ].map(({ n, title, text, Icon }) => (
            <div key={n} className="flex gap-4 rounded-2xl bg-white p-5">
              <span className="grid size-11 shrink-0 place-items-center rounded-full bg-brand-50 text-brand-500">
                <Icon className="size-5" aria-hidden />
              </span>
              <div>
                <h3 className="font-semibold">
                  {n}. {title}
                </h3>
                <p className="mt-1 text-sm text-muted">{text}</p>
              </div>
            </div>
          ))}
        </div>
        <Link
          href={href(locale, paths.sell)}
          className="mt-4 flex items-center justify-between gap-4 rounded-2xl bg-ink p-5 text-white hover:bg-black"
        >
          <span>
            <span className="block font-semibold">{fmt(dict.common.sell)}</span>
            <span className="text-sm text-white/70">{dict.sell.pricingSubtitle}</span>
          </span>
          <ArrowRight className="size-6 shrink-0" aria-hidden />
        </Link>
      </Section>
    </div>
  );
}
