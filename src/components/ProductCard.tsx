// Tarjeta de producto. Sin hooks: sirve tanto en páginas del servidor como del navegador.
import Image from "next/image";
import Link from "next/link";
import { BadgeCheck } from "lucide-react";
import type { Locale } from "@/config/site";
import type { Dictionary } from "@/i18n/dictionaries";
import { fmt, formatPriceRange, tr } from "@/i18n/format";
import { LocalPrice } from "./Currency";
import { href, paths } from "@/lib/paths";
import type { Product, Store } from "@/lib/types";
import { FavoriteButton } from "./FavoriteButton";

export type CardLabels = Pick<Dictionary["common"], "moqShort" | "approx" | "featured" | "verified">;

export function ProductCard({
  product,
  store,
  locale,
  labels,
  priority = false,
}: {
  product: Product;
  store: Pick<Store, "name" | "nameZh" | "verified"> | null;
  locale: Locale;
  labels: CardLabels;
  priority?: boolean;
}) {
  const title = tr(product.title, locale);
  const storeName = store ? (locale === "zh" ? store.nameZh : store.name) : "";

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-2xl bg-white shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition hover:shadow-lg">
      <Link href={href(locale, paths.product(product.id))} className="flex flex-1 flex-col">
        <div className="relative aspect-square overflow-hidden bg-surface">
          <Image
            src={product.images[0]}
            alt={title}
            fill
            sizes="(min-width: 1280px) 240px, (min-width: 768px) 25vw, 50vw"
            priority={priority}
            className="object-cover transition duration-300 group-hover:scale-105"
          />
          {product.featured && (
            <span className="absolute left-2 top-2 rounded-md bg-brand-500 px-1.5 py-0.5 text-[11px] font-bold text-white">
              {labels.featured}
            </span>
          )}
        </div>
        <div className="flex flex-1 flex-col gap-1 p-2.5 sm:p-3">
          <h3 className="line-clamp-2 text-[13px] leading-snug text-ink sm:text-sm">{title}</h3>
          <div className="mt-auto pt-1">
            <p className="text-base font-bold leading-tight text-brand-500 sm:text-lg">
              {formatPriceRange(product.priceMin, product.priceMax, locale)}
            </p>
            <LocalPrice pen={product.priceMin} className="block text-[11px] text-muted" />
            <p className="text-[11px] text-muted">{fmt(labels.moqShort, { n: product.moq, unit: tr(product.unit, locale) })}</p>
          </div>
          {store && (
            <p className="flex items-center gap-1 truncate border-t border-line pt-1.5 text-[11px] text-muted">
              {store.verified && <BadgeCheck className="size-3.5 shrink-0 text-success" aria-label={labels.verified} />}
              <span className="truncate">{storeName}</span>
            </p>
          )}
        </div>
      </Link>
      <div className="absolute right-2 top-2">
        <FavoriteButton productId={product.id} />
      </div>
    </article>
  );
}

export function ProductGrid({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-2 gap-2.5 sm:gap-3 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">{children}</div>
  );
}
