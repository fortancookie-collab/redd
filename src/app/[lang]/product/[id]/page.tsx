import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BadgeCheck, ChevronRight, Clock, Eye, MapPin, Package, ShieldCheck } from "lucide-react";
import { getDictionary, getDictionaryFor, getLocale } from "@/i18n/dictionaries";
import { site } from "@/config/site";
import { fmt, formatCompact, formatPriceRange, tr } from "@/i18n/format";
import { getAllProductIds, getCategory, getProduct, getProducts, getStoreById, getStoresMap } from "@/lib/data";
import { href, paths } from "@/lib/paths";
import { ContactWhatsapp } from "@/components/ContactWhatsapp";
import { LocalPrice } from "@/components/Currency";
import { FavoriteButton } from "@/components/FavoriteButton";
import { FollowButton } from "@/components/FollowButton";
import { ProductCard, ProductGrid } from "@/components/ProductCard";
import { ProductGallery } from "@/components/ProductGallery";
import { Section } from "@/components/Section";
import { ShareButton } from "@/components/ShareButton";

export async function generateStaticParams() {
  const ids = await getAllProductIds();
  return ids.map((id) => ({ id }));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/product/[id]">): Promise<Metadata> {
  const { id } = await params;
  const locale = await getLocale();
  const product = await getProduct(id);
  if (!product) return {};
  const title = tr(product.title, locale);
  const description = tr(product.description, locale).slice(0, 160);
  // Vista previa al compartir en WhatsApp, Facebook, etc.
  return {
    title,
    description,
    openGraph: {
      type: "website",
      siteName: site.name,
      title,
      description,
      url: href(locale, paths.product(product.id)),
      images: [{ url: product.images[0], alt: title }],
    },
    twitter: { card: "summary_large_image", title, description, images: [product.images[0]] },
  };
}

export default function ProductPage({ params }: PageProps<"/[lang]/product/[id]">) {
  return (
    <Suspense fallback={<ProductSkeleton />}>
      <ProductContent params={params} />
    </Suspense>
  );
}

function ProductSkeleton() {
  return (
    <div className="mx-auto grid max-w-7xl gap-4 md:grid-cols-2 md:gap-8 md:px-4 md:pt-4" aria-busy>
      <div className="aspect-square animate-pulse bg-white md:rounded-2xl" />
      <div className="space-y-3 px-4 md:px-0">
        <div className="h-24 animate-pulse rounded-2xl bg-brand-100" />
        <div className="h-40 animate-pulse rounded-2xl bg-white" />
        <div className="h-28 animate-pulse rounded-2xl bg-white" />
      </div>
    </div>
  );
}

async function ProductContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const locale = await getLocale();
  const dict = await getDictionary();
  const product = await getProduct(id);
  if (!product) notFound();

  const [store, category, storesMap, esDict] = await Promise.all([
    getStoreById(product.storeId),
    getCategory(product.category),
    getStoresMap(),
    getDictionaryFor("es"),
  ]);
  if (!store) notFound();

  const [moreFromStore, related] = await Promise.all([
    getProducts({ storeId: store.id, excludeId: product.id, limit: 5 }),
    getProducts({ category: product.category, excludeId: product.id, limit: 10 }),
  ]);

  const title = tr(product.title, locale);
  const storeName = locale === "zh" ? store.nameZh : store.name;
  const c = dict.common;
  const p = dict.product;

  const productPath = href(locale, paths.product(product.id));
  const whatsapp = {
    productId: product.id,
    storeId: store.id,
    whatsapp: store.whatsapp,
    message: fmt(p.message, { product: title }),
    messageStore: fmt(esDict.product.message, { product: product.title.es }),
    url: `${site.url}${productPath}`,
  };

  return (
    <div className="pb-20 md:pb-0">
      {/* Migas de pan */}
      <nav aria-label="breadcrumb" className="mx-auto hidden max-w-7xl px-4 pt-4 text-sm text-muted md:block">
        <ol className="flex items-center gap-1">
          <li>
            <Link href={href(locale)} className="hover:text-brand-600">
              {c.home}
            </Link>
          </li>
          {category && (
            <li className="flex items-center gap-1">
              <ChevronRight className="size-4" aria-hidden />
              <Link href={href(locale, paths.category(category.slug))} className="hover:text-brand-600">
                {tr(category.name, locale)}
              </Link>
            </li>
          )}
          <li className="flex min-w-0 items-center gap-1">
            <ChevronRight className="size-4 shrink-0" aria-hidden />
            <span className="truncate text-ink">{title}</span>
          </li>
        </ol>
      </nav>

      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-4 md:grid-cols-2 md:gap-8 md:px-4 md:pt-4">
        <div className="min-w-0">
          <ProductGallery images={product.images} alt={title} />
        </div>

        <div className="min-w-0 space-y-3 px-4 md:px-0">
          {/* Precio */}
          <div className="rounded-2xl bg-gradient-to-r from-brand-500 to-brand-400 p-4 text-white">
            <p className="text-xs text-white/80">{c.priceRef}</p>
            <p className="text-3xl font-extrabold">{formatPriceRange(product.priceMin, product.priceMax, locale)}</p>
            <LocalPrice pen={product.priceMin} max={product.priceMax} className="block text-sm text-white/85" />
          </div>

          <div className="rounded-2xl bg-white p-4">
            <div className="flex items-start gap-3">
              <h1 className="min-w-0 flex-1 text-lg font-bold leading-snug sm:text-xl">{title}</h1>
              <ShareButton path={productPath} title={title} text={fmt(p.shareText, { product: title })} className="-mr-1 -mt-1 shrink-0" />
            </div>
            <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-xl bg-surface p-3">
                <dt className="flex items-center gap-1 text-xs text-muted">
                  <Package className="size-3.5" aria-hidden />
                  {c.moq}
                </dt>
                <dd className="mt-0.5 font-semibold">
                  {product.moq} {tr(product.unit, locale)}
                </dd>
              </div>
              <div className="rounded-xl bg-surface p-3">
                <dt className="flex items-center gap-1 text-xs text-muted">
                  <Eye className="size-3.5" aria-hidden />
                  {dict.dashboard.views}
                </dt>
                <dd className="mt-0.5 font-semibold">{formatCompact(product.views, locale)}</dd>
              </div>
            </dl>
            <div className="mt-4 hidden gap-2 md:flex">
              <ContactWhatsapp {...whatsapp} className="flex-1" />
              <FavoriteButton productId={product.id} variant="full" />
            </div>
            <details className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-950">
              <summary className="flex cursor-pointer items-center gap-1.5 font-semibold">
                <ShieldCheck className="size-4" aria-hidden />
                {p.safetyTitle}
              </summary>
              <ul className="mt-2 list-disc space-y-1 pb-1 pl-5">
                <li>{p.safety1}</li>
                <li>{p.safety2}</li>
                <li>{fmt(p.safety3)}</li>
              </ul>
            </details>
          </div>

          {/* Tienda */}
          <div className="rounded-2xl bg-white p-4">
            <div className="flex items-center gap-3">
              <Link
                href={href(locale, paths.store(store.slug))}
                className="relative size-14 shrink-0 overflow-hidden rounded-xl bg-surface"
              >
                <Image src={store.logo} alt="" fill sizes="56px" className="object-cover" />
              </Link>
              <div className="min-w-0 flex-1">
                <Link
                  href={href(locale, paths.store(store.slug))}
                  className="flex items-center gap-1 font-semibold hover:text-brand-600"
                >
                  <span className="truncate">{storeName}</span>
                  {store.verified && <BadgeCheck className="size-4 shrink-0 text-success" aria-label={c.verified} />}
                </Link>
                <p className="mt-0.5 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-muted">
                  <span className="flex items-center gap-1">
                    <MapPin className="size-3.5" aria-hidden />
                    {tr(store.city, locale)}
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="size-3.5" aria-hidden />
                    {fmt(c.responds, { time: tr(store.responseTime, locale) })}
                  </span>
                </p>
              </div>
              <FollowButton storeId={store.id} size="sm" />
            </div>
            <Link
              href={href(locale, paths.store(store.slug))}
              className="mt-3 flex h-10 items-center justify-center rounded-full border border-line text-sm font-medium hover:border-brand-200 hover:text-brand-600"
            >
              {c.viewStore}
            </Link>
          </div>

          {/* Descripción */}
          <div className="rounded-2xl bg-white p-4">
            <h2 className="font-semibold">{p.description}</h2>
            <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-ink/90">
              {tr(product.description, locale)}
            </p>
            {category && (
              <p className="mt-3 text-sm text-muted">
                {p.category}:{" "}
                <Link href={href(locale, paths.category(category.slug))} className="text-brand-600 hover:underline">
                  {tr(category.name, locale)}
                </Link>
              </p>
            )}
          </div>
          <p className="px-1 text-xs text-muted">{fmt(dict.home.noSalesNote)}</p>
        </div>
      </div>

      {moreFromStore.length > 0 && (
        <Section title={p.moreFromStore} className="mt-8">
          <ProductGrid>
            {moreFromStore.map((item) => (
              <ProductCard key={item.id} product={item} store={storesMap[item.storeId] ?? null} locale={locale} labels={c} />
            ))}
          </ProductGrid>
        </Section>
      )}

      {related.length > 0 && (
        <Section title={p.related} className="mt-8">
          <ProductGrid>
            {related.map((item) => (
              <ProductCard key={item.id} product={item} store={storesMap[item.storeId] ?? null} locale={locale} labels={c} />
            ))}
          </ProductGrid>
        </Section>
      )}

      {/* Barra de contacto fija en celulares (encima del menú inferior) */}
      <div className="fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-30 flex gap-2 border-t border-line bg-white p-2.5 md:hidden">
        <FavoriteButton productId={product.id} variant="full" />
        <ContactWhatsapp {...whatsapp} className="flex-1" />
      </div>
    </div>
  );
}
