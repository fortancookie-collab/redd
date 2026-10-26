import type { Metadata } from "next";
import { getDictionary } from "@/i18n/dictionaries";
import { getAllProductsForPanel, getAllStoresForPanel, getPlans } from "@/lib/data";
import { AdminPanel } from "./AdminPanel";

export async function generateMetadata(): Promise<Metadata> {
  const dict = await getDictionary();
  return { title: dict.admin.title, robots: { index: false } };
}

export default async function AdminPage() {
  const [stores, products, plans] = await Promise.all([getAllStoresForPanel(), getAllProductsForPanel(), getPlans()]);
  return (
    <div className="mx-auto max-w-5xl px-4 py-4">
      <AdminPanel stores={stores} products={products} plans={plans} />
    </div>
  );
}
