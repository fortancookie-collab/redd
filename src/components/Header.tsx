import Link from "next/link";
import { Heart, Store } from "lucide-react";
import { getDictionary, getLocale } from "@/i18n/dictionaries";
import { fmt } from "@/i18n/format";
import { href, paths } from "@/lib/paths";
import { AccountButton } from "./AccountButton";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { Logo } from "./Logo";
import { SearchBar } from "./SearchBar";

export async function Header() {
  const locale = await getLocale();
  const dict = await getDictionary();
  const search = (
    <SearchBar locale={locale} placeholder={dict.common.searchPlaceholder} button={dict.common.search} />
  );

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-2.5 md:gap-6 md:py-3">
        <Logo locale={locale} />
        <div className="hidden flex-1 md:block">{search}</div>
        <nav className="ml-auto flex items-center md:ml-0">
          <LanguageSwitcher compact />
          <Link
            href={href(locale, paths.favorites)}
            className="hidden h-10 items-center gap-1.5 rounded-full px-3 text-sm font-medium hover:bg-surface md:flex"
          >
            <Heart className="size-5" aria-hidden />
            <span className="hidden lg:inline">{dict.common.favorites}</span>
            <span className="sr-only lg:hidden">{dict.common.favorites}</span>
          </Link>
          <AccountButton />
          <Link
            href={href(locale, paths.sell)}
            className="ml-2 hidden h-10 items-center gap-2 rounded-full bg-ink px-4 text-sm font-semibold text-white hover:bg-black md:flex"
          >
            <Store className="size-4" aria-hidden />
            {fmt(dict.common.sell)}
          </Link>
        </nav>
      </div>
      <div className="px-4 pb-2.5 md:hidden">{search}</div>
    </header>
  );
}
