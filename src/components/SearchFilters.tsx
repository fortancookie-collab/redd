"use client";

import { useRouter } from "next/navigation";
import { SlidersHorizontal } from "lucide-react";
import { useState } from "react";
import { useI18n } from "@/i18n/client";
import { tr } from "@/i18n/format";
import type { Category } from "@/lib/types";

export type FilterValues = {
  q?: string;
  category?: string;
  sort?: string;
  min?: string;
  max?: string;
};

/** Filtros del buscador. Cada cambio actualiza la URL (se puede compartir el enlace). */
export function SearchFilters({
  basePath,
  values,
  categories,
  lockCategory = false,
}: {
  basePath: string;
  values: FilterValues;
  categories: Category[];
  lockCategory?: boolean;
}) {
  const { locale, dict } = useI18n();
  const router = useRouter();
  const s = dict.search;
  const [showPrice, setShowPrice] = useState(Boolean(values.min || values.max));

  const go = (patch: Partial<FilterValues>) => {
    const next = { ...values, ...patch };
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(next)) {
      if (value && !(lockCategory && key === "category")) params.set(key, value);
    }
    const qs = params.toString();
    router.push(qs ? `${basePath}?${qs}` : basePath, { scroll: false });
  };

  const select =
    "h-10 min-w-0 rounded-full border border-line bg-white px-3 text-base font-medium outline-none focus:border-brand-400 md:text-sm";

  return (
    <div className="space-y-2">
      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 md:mx-0 md:flex-wrap md:px-0">
        {!lockCategory && (
          <select
            aria-label={s.category}
            value={values.category ?? ""}
            onChange={(e) => go({ category: e.target.value || undefined })}
            className={`${select} shrink-0`}
          >
            <option value="">{s.allCategories}</option>
            {categories.map((c) => (
              <option key={c.slug} value={c.slug}>
                {tr(c.name, locale)}
              </option>
            ))}
          </select>
        )}
        <select
          aria-label={s.sort}
          value={values.sort ?? "relevance"}
          onChange={(e) => go({ sort: e.target.value === "relevance" ? undefined : e.target.value })}
          className={`${select} shrink-0`}
        >
          <option value="relevance">{s.sortRelevance}</option>
          <option value="newest">{s.sortNewest}</option>
          <option value="popular">{s.sortPopular}</option>
          <option value="price-asc">{s.sortPriceLow}</option>
          <option value="price-desc">{s.sortPriceHigh}</option>
        </select>
        <button
          type="button"
          onClick={() => setShowPrice((v) => !v)}
          aria-expanded={showPrice}
          className={`flex h-10 shrink-0 items-center gap-1.5 rounded-full border px-3 text-sm font-medium ${
            values.min || values.max ? "border-brand-400 bg-brand-50 text-brand-600" : "border-line bg-white"
          }`}
        >
          <SlidersHorizontal className="size-4" aria-hidden />
          {s.priceRange}
        </button>
      </div>

      {showPrice && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const data = new FormData(e.currentTarget);
            go({
              min: String(data.get("min") || "") || undefined,
              max: String(data.get("max") || "") || undefined,
            });
          }}
          className="flex flex-wrap items-center gap-2 rounded-2xl bg-white p-3"
        >
          <input
            name="min"
            type="number"
            min={0}
            inputMode="decimal"
            defaultValue={values.min}
            placeholder={s.min}
            aria-label={s.min}
            className="h-10 w-24 rounded-full border border-line px-3 text-base outline-none focus:border-brand-400 md:text-sm"
          />
          <span className="text-muted">–</span>
          <input
            name="max"
            type="number"
            min={0}
            inputMode="decimal"
            defaultValue={values.max}
            placeholder={s.max}
            aria-label={s.max}
            className="h-10 w-24 rounded-full border border-line px-3 text-base outline-none focus:border-brand-400 md:text-sm"
          />
          <button type="submit" className="h-10 rounded-full bg-brand-500 px-4 text-sm font-semibold text-white">
            {s.apply}
          </button>
          {(values.min || values.max) && (
            <button
              type="button"
              onClick={() => go({ min: undefined, max: undefined })}
              className="h-10 px-2 text-sm text-muted underline"
            >
              {s.clear}
            </button>
          )}
        </form>
      )}
    </div>
  );
}
