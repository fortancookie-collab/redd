import Link from "next/link";
import { getDictionary, getLocale } from "@/i18n/dictionaries";
import { tr } from "@/i18n/format";
import { getCategories } from "@/lib/data";
import { href, paths } from "@/lib/paths";

/** Franja de categorías bajo el encabezado (solo en pantallas medianas y grandes). */
export async function CategoryNav() {
  const locale = await getLocale();
  const dict = await getDictionary();
  const categories = await getCategories();

  return (
    <nav aria-label={dict.common.categories} className="hidden border-b border-line bg-white md:block">
      <ul className="no-scrollbar mx-auto flex max-w-7xl gap-1 overflow-x-auto px-4 py-1.5 text-sm">
        {categories.map((c) => (
          <li key={c.slug} className="shrink-0">
            <Link
              href={href(locale, paths.category(c.slug))}
              className="block rounded-full px-3 py-1.5 text-muted hover:bg-brand-50 hover:text-brand-600"
            >
              {tr(c.name, locale)}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
