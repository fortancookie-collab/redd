import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BadgeCheck, Calendar, Clock, Crown, MapPin, Users } from "lucide-react";
import { getDictionary, getDictionaryFor, getLocale } from "@/i18n/dictionaries";
import { site } from "@/config/site";
import { fmt, formatCompact, formatDate, tr } from "@/i18n/format";
import { getAllStoreSlugs, getCategories, getProducts, getStore } from "@/lib/data";
import { href, paths } from "@/lib/paths";
import { ContactWhatsapp } from "@/components/ContactWhatsapp";
import { FollowButton } from "@/components/FollowButton";
import { ProductCard, ProductGrid } from "@/components/ProductCard";

export async function generateStaticParams() {
  const slugs = await getAllStoreSlugs();
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/store/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const locale = await getLocale();
  const store = await getStore(slug);
  if (!store) return {};
  return {
    title: locale === "zh" ? store.nameZh : store.name,
    description: tr(store.description, locale),
  };
}

export default function StorePage({ params }: PageProps<"/[lang]/store/[slug]">) {
  return (
    <Suspense
      fallback={
        <div aria-busy>
          <div className="h-36 animate-pulse bg-brand-100 sm:h-56" />
          <div className="mx-auto -mt-12 max-w-7xl px-4">
            <div className="h-56 animate-pulse rounded-3xl bg-white" />
          </div>
        </div>
      }
    >
      <StoreContent params={params} />
    </Suspense>
  );
}

async function StoreContent({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const locale = await getLocale();
  const dict = await getDictionary();
  const store = await getStore(slug);
  if (!store) notFound();

  const [products, categories, esDict] = await Promise.all([
    getProducts({ storeId: store.id }),
    getCategories(),
    getDictionaryFor("es"),
  ]);
  const c = dict.common;
  const name = locale === "zh" ? store.nameZh : store.name;
  const storeCategories = categories.filter((cat) => store.categories.includes(cat.slug));

  return (
    <div>
      <div className="relative h-36 bg-brand-100 sm:h-56">
        <Image src={store.banner} alt="" fill priority sizes="100vw" className="object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
      </div>

      <div className="mx-auto max-w-7xl px-4">
        <div className="relative -mt-12 rounded-3xl bg-white p-4 shadow-sm sm:-mt-16 sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
            <div className="relative -mt-12 size-24 shrink-0 overflow-hidden rounded-2xl border-4 border-white bg-white shadow sm:-mt-16 sm:size-28">
              <Image src={store.logo} alt="" fill sizes="112px" className="object-cover" />
            </div>
            <div className="min-w-0 flex-1">
              <h1 className="flex flex-wrap items-center gap-2 text-xl font-bold sm:text-2xl">
                {name}
                {store.verified && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-success/10 px-2 py-0.5 text-xs font-semibold text-success-dark">
                    <BadgeCheck className="size-4" aria-hidden />
                    {c.verified}
                  </span>
                )}
                {store.plan === "premium" && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">
                    <Crown className="size-3.5" aria-hidden />
                    {dict.plans.premium}
                  </span>
                )}
              </h1>
              {locale !== "zh" && <p className="text-sm text-muted">{store.nameZh}</p>}
              <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
                <li className="flex items-center gap-1">
                  <MapPin className="size-4" aria-hidden />
                  {tr(store.city, locale)}, {store.province}
                </li>
                <li className="flex items-center gap-1">
                  <Users className="size-4" aria-hidden />
                  {formatCompact(store.followers, locale)} {c.followers}
                </li>
                <li className="flex items-center gap-1">
                  <Clock className="size-4" aria-hidden />
                  {fmt(c.responds, { time: tr(store.responseTime, locale) })}
                </li>
                <li className="flex items-center gap-1">
                  <Calendar className="size-4" aria-hidden />
                  {fmt(c.years, { n: store.yearsInBusiness })}
                </li>
              </ul>
            </div>
            <div className="flex flex-wrap gap-2">
              <FollowButton storeId={store.id} />
              <ContactWhatsapp
                productId={`store-${store.id}`}
                storeId={store.id}
                whatsapp={store.whatsapp}
                message={fmt(dict.product.message, { product: name })}
                messageStore={fmt(esDict.product.message, { product: store.name })}
                url={`${site.url}${href(locale, paths.store(store.slug))}`}
                className="!h-10 !px-4 text-sm"
              />
            </div>
          </div>

          <div className="mt-4 border-t border-line pt-4">
            <h2 className="text-sm font-semibold">{dict.store.about}</h2>
            <p className="mt-1 text-sm text-ink/90">{tr(store.description, locale)}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {storeCategories.map((cat) => (
                <span key={cat.slug} className="rounded-full bg-surface px-3 py-1 text-xs text-muted">
                  {tr(cat.name, locale)}
                </span>
              ))}
            </div>
            <p className="mt-3 text-xs text-muted">
              {fmt(dict.store.memberSince, { date: formatDate(store.joinedAt, locale) })}
            </p>
          </div>
        </div>

        <h2 className="mb-3 mt-8 text-lg font-bold">
          {dict.store.products} ({products.length})
        </h2>
        <ProductGrid>
          {products.map((p, i) => (
            <ProductCard key={p.id} product={p} store={store} locale={locale} labels={c} priority={i < 4} />
          ))}
        </ProductGrid>
      </div>
    </div>
  );
}
