import type { Metadata } from "next";
import { getDictionary } from "@/i18n/dictionaries";
import { getProducts, getStoreProductCount, getStores } from "@/lib/data";
import { FavoritesView } from "./FavoritesView";

export async function generateMetadata(): Promise<Metadata> {
  const dict = await getDictionary();
  return { title: dict.favorites.title };
}

export default async function FavoritesPage() {
  const dict = await getDictionary();
  // Demo: se envían todos los productos y el navegador filtra los favoritos guardados.
  // Con la base de datos real se pedirán solo los IDs guardados.
  const [products, stores] = await Promise.all([getProducts(), getStores()]);
  const counts = Object.fromEntries(
    await Promise.all(stores.map(async (s) => [s.id, await getStoreProductCount(s.id)] as const)),
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-4">
      <h1 className="mb-4 text-xl font-bold sm:text-2xl">{dict.favorites.title}</h1>
      <FavoritesView products={products} stores={stores} productCounts={counts} />
    </div>
  );
}
