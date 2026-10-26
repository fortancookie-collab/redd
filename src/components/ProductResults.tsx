import Link from "next/link";
import { SearchX } from "lucide-react";
import { getDictionary, getLocale } from "@/i18n/dictionaries";
import { fmt } from "@/i18n/format";
import { getCategories, getProducts, getStoresMap, type SortKey } from "@/lib/data";
import { href, paths } from "@/lib/paths";
import { ProductCard, ProductGrid } from "./ProductCard";
import { SearchFilters, type FilterValues } from "./SearchFilters";

const SORTS: SortKey[] = ["relevance", "newest", "price-asc", "price-desc", "popular"];

function one(value: string | string[] | undefined): string | undefined {
  const v = Array.isArray(value) ? value[0] : value;
  return v?.trim() || undefined;
}

function toNumber(value?: string): number | undefined {
  if (!value) return undefined;
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? n : undefined;
}

/** Lista de productos con filtros. La usan el buscador y las páginas de categoría. */
export async function ProductResults({
  searchParams,
  basePath,
  fixedCategory,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
  basePath: string;
  fixedCategory?: string;
}) {
  const locale = await getLocale();
  const dict = await getDictionary();
  const raw = await searchParams;

  const values: FilterValues = {
    q: one(raw.q),
    category: fixedCategory ?? one(raw.category),
    sort: one(raw.sort),
    min: one(raw.min),
    max: one(raw.max),
  };
  const sort = SORTS.includes(values.sort as SortKey) ? (values.sort as SortKey) : "relevance";

  const [products, categories, storesMap] = await Promise.all([
    getProducts({
      q: values.q,
      category: values.category,
      sort,
      minPrice: toNumber(values.min),
      maxPrice: toNumber(values.max),
    }),
    getCategories(),
    getStoresMap(),
  ]);

  return (
    <div className="space-y-4">
      {values.q && <h1 className="text-lg font-bold sm:text-xl">{fmt(dict.search.resultsFor, { q: values.q })}</h1>}
      <SearchFilters basePath={basePath} values={values} categories={categories} lockCategory={!!fixedCategory} />
      <p className="text-sm text-muted">{fmt(dict.search.results, { n: products.length })}</p>
      {products.length > 0 ? (
        <ProductGrid>
          {products.map((p, i) => (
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
      ) : (
        <div className="rounded-2xl bg-white px-4 py-16 text-center">
          <SearchX className="mx-auto size-12 text-muted/60" aria-hidden />
          <p className="mt-3 font-semibold">{dict.common.noResults}</p>
          <p className="mt-1 text-sm text-muted">{dict.search.tryAgain}</p>
          <Link
            href={href(locale, paths.search)}
            className="mt-5 inline-flex h-10 items-center rounded-full bg-brand-500 px-5 text-sm font-semibold text-white"
          >
            {dict.search.clear}
          </Link>
        </div>
      )}
    </div>
  );
}

export function ResultsSkeleton() {
  return (
    <div className="space-y-4" aria-busy>
      <div className="flex gap-2">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-10 w-32 animate-pulse rounded-full bg-white" />
        ))}
      </div>
      <ProductGrid>
        {Array.from({ length: 10 }, (_, i) => (
          <div key={i} className="aspect-[3/4] animate-pulse rounded-2xl bg-white" />
        ))}
      </ProductGrid>
    </div>
  );
}
