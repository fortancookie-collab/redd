import Link from "next/link";
import { site } from "@/config/site";
import { getDictionary, getLocale } from "@/i18n/dictionaries";
import { fmt } from "@/i18n/format";
import { href, paths } from "@/lib/paths";
import { Logo } from "./Logo";

export async function Footer() {
  const locale = await getLocale();
  const dict = await getDictionary();
  const f = dict.footer;

  const columns = [
    {
      title: f.buyers,
      links: [
        { label: dict.common.categories, path: paths.categories },
        { label: dict.common.stores, path: paths.stores },
        { label: dict.common.favorites, path: paths.favorites },
      ],
    },
    {
      title: f.merchants,
      links: [
        { label: fmt(dict.common.sell), path: paths.sell },
        { label: f.plans, path: `${paths.sell}#plans` },
        { label: dict.common.login, path: paths.login },
      ],
    },
  ];

  return (
    <footer className="mt-12 hidden border-t border-line bg-white md:block">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 md:grid-cols-4">
        <div className="md:col-span-2">
          <Logo locale={locale} variant="full" />
          <p className="mt-3 max-w-sm text-sm text-muted">{fmt(f.disclaimer)}</p>
          <p className="mt-3 text-sm text-muted">
            <a href={`mailto:${site.supportEmail}`} className="font-medium text-ink hover:text-brand-600">
              {site.supportEmail}
            </a>
          </p>
        </div>
        {columns.map((col) => (
          <div key={col.title}>
            <h2 className="text-sm font-semibold">{col.title}</h2>
            <ul className="mt-3 space-y-2 text-sm text-muted">
              {col.links.map((l) => (
                <li key={l.label}>
                  <Link href={href(locale, l.path)} className="hover:text-brand-600">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-line py-4 text-center text-xs text-muted">
        © 2026 {site.name}. {f.rights}
      </div>
    </footer>
  );
}
