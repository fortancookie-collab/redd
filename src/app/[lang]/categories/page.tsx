import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { getDictionary, getLocale } from "@/i18n/dictionaries";
import { tr } from "@/i18n/format";
import { getCategories, getProducts } from "@/lib/data";
import { href, paths } from "@/lib/paths";
import { CategoryIcon } from "@/components/CategoryIcon";

export async function generateMetadata(): Promise<Metadata> {
  const dict = await getDictionary();
  return { title: dict.common.categories };
}

export default async function CategoriesPage() {
  const locale = await getLocale();
  const dict = await getDictionary();
  const categories = await getCategories();
  const counts = await Promise.all(categories.map((c) => getProducts({ category: c.slug }).then((l) => l.length)));

  return (
    <div className="mx-auto max-w-7xl px-4 py-4">
      <h1 className="mb-4 text-xl font-bold sm:text-2xl">{dict.common.categories}</h1>
      <ul className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
        {categories.map((c, i) => (
          <li key={c.slug}>
            <Link
              href={href(locale, paths.category(c.slug))}
              className="flex items-center gap-4 rounded-2xl bg-white p-4 transition hover:shadow-md"
            >
              <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-brand-50 text-brand-500">
                <CategoryIcon name={c.icon} className="size-6" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{tr(c.name, locale)}</span>
                <span className="text-sm text-muted">
                  {counts[i]} {dict.common.products}
                </span>
              </span>
              <ChevronRight className="size-5 text-muted" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
