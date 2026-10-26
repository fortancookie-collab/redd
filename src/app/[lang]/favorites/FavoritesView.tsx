"use client";

import Link from "next/link";
import { Heart } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { useFavorites, useFollowed, useHydrated } from "@/lib/local-store";
import { href, paths } from "@/lib/paths";
import type { Product, Store } from "@/lib/types";
import { ProductCard, ProductGrid } from "@/components/ProductCard";
import { StoreCard } from "@/components/StoreCard";

export function FavoritesView({
  products,
  stores,
  productCounts,
}: {
  products: Product[];
  stores: Store[];
  productCounts: Record<string, number>;
}) {
  const { locale, dict } = useI18n();
  const [favorites] = useFavorites();
  const [followed] = useFollowed();
  const hydrated = useHydrated();
  const f = dict.favorites;

  if (!hydrated) return <div className="h-64 animate-pulse rounded-2xl bg-white" />;

  const saved = favorites.map((id) => products.find((p) => p.id === id)).filter((p): p is Product => !!p);
  const followedStores = stores.filter((s) => followed.includes(s.id));
  const storesById = Object.fromEntries(stores.map((s) => [s.id, s]));

  return (
    <div className="space-y-8">
      <section>
        <h2 className="mb-3 font-semibold">
          {f.savedProducts} ({saved.length})
        </h2>
        {saved.length ? (
          <ProductGrid>
            {saved.map((p) => (
              <ProductCard key={p.id} product={p} store={storesById[p.storeId] ?? null} locale={locale} labels={dict.common} />
            ))}
          </ProductGrid>
        ) : (
          <div className="rounded-2xl bg-white px-4 py-12 text-center">
            <Heart className="mx-auto size-10 text-muted/50" aria-hidden />
            <p className="mt-3 text-muted">{f.empty}</p>
            <Link
              href={href(locale, paths.search)}
              className="mt-4 inline-flex h-10 items-center rounded-full bg-brand-500 px-5 text-sm font-semibold text-white"
            >
              {f.cta}
            </Link>
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-3 font-semibold">
          {f.followedStores} ({followedStores.length})
        </h2>
        {followedStores.length ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {followedStores.map((s) => (
              <StoreCard key={s.id} store={s} locale={locale} common={dict.common} productCount={productCounts[s.id] ?? 0} />
            ))}
          </div>
        ) : (
          <p className="rounded-2xl bg-white p-6 text-center text-muted">{f.emptyStores}</p>
        )}
      </section>
      <p className="text-center text-xs text-muted">{f.localNote}</p>
    </div>
  );
}
