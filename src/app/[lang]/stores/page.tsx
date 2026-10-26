import type { Metadata } from "next";
import { getDictionary, getLocale } from "@/i18n/dictionaries";
import { fmt } from "@/i18n/format";
import { getStoreProductCount, getStores } from "@/lib/data";
import { StoreCard } from "@/components/StoreCard";

export async function generateMetadata(): Promise<Metadata> {
  const dict = await getDictionary();
  return { title: dict.stores.title };
}

export default async function StoresPage() {
  const locale = await getLocale();
  const dict = await getDictionary();
  const stores = await getStores();
  const counts = await Promise.all(stores.map((s) => getStoreProductCount(s.id)));

  return (
    <div className="mx-auto max-w-7xl px-4 py-4">
      <h1 className="text-xl font-bold sm:text-2xl">{dict.stores.title}</h1>
      <p className="mt-1 text-sm text-muted">{fmt(dict.stores.subtitle)}</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {stores.map((s, i) => (
          <StoreCard key={s.id} store={s} locale={locale} common={dict.common} productCount={counts[i]} />
        ))}
      </div>
    </div>
  );
}
