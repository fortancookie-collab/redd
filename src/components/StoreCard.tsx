import Image from "next/image";
import Link from "next/link";
import { BadgeCheck, MapPin } from "lucide-react";
import type { Locale } from "@/config/site";
import type { Dictionary } from "@/i18n/dictionaries";
import { formatCompact, tr } from "@/i18n/format";
import { href, paths } from "@/lib/paths";
import type { Store } from "@/lib/types";
import { FollowButton } from "./FollowButton";

export function StoreCard({
  store,
  locale,
  common,
  productCount,
}: {
  store: Store;
  locale: Locale;
  common: Dictionary["common"];
  productCount: number;
}) {
  const name = locale === "zh" ? store.nameZh : store.name;
  return (
    <article className="relative overflow-hidden rounded-2xl bg-white shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition hover:shadow-lg">
      <Link href={href(locale, paths.store(store.slug))} className="block">
        <div className="relative h-20 bg-brand-100">
          <Image src={store.banner} alt="" fill sizes="(min-width: 768px) 33vw, 100vw" className="object-cover" />
        </div>
        <div className="flex gap-3 p-4 pt-0">
          <div className="relative -mt-7 size-14 shrink-0 overflow-hidden rounded-xl border-4 border-white bg-white shadow">
            <Image src={store.logo} alt="" fill sizes="56px" className="object-cover" />
          </div>
          <div className="min-w-0 flex-1 pt-2 pr-20">
            <h3 className="flex items-center gap-1 font-semibold">
              <span className="truncate">{name}</span>
              {store.verified && <BadgeCheck className="size-4 shrink-0 text-success" aria-label={common.verified} />}
            </h3>
            <p className="mt-0.5 flex items-center gap-1 text-xs text-muted">
              <MapPin className="size-3.5" aria-hidden />
              {tr(store.city, locale)}
            </p>
            <p className="mt-1 text-xs text-muted">
              {productCount} {common.products} · {formatCompact(store.followers, locale)} {common.followers}
            </p>
          </div>
        </div>
      </Link>
      <div className="absolute right-3 top-[5.75rem]">
        <FollowButton storeId={store.id} size="sm" />
      </div>
    </article>
  );
}
