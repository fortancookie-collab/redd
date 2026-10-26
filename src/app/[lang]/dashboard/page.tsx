import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDictionary } from "@/i18n/dictionaries";
import { getAllProductsForPanel, getCategories, getPlans, getStoreById } from "@/lib/data";
import { DEMO_STORE_ID } from "@/lib/demo";
import { Dashboard } from "./Dashboard";

export async function generateMetadata(): Promise<Metadata> {
  const dict = await getDictionary();
  return { title: dict.dashboard.title, robots: { index: false } };
}

export default async function DashboardPage() {
  // Demo: siempre la tienda de prueba. Con login real se usa la tienda del usuario.
  const [store, allProducts, categories, plans] = await Promise.all([
    getStoreById(DEMO_STORE_ID),
    getAllProductsForPanel(),
    getCategories(),
    getPlans(),
  ]);
  if (!store) notFound();
  const products = allProducts.filter((p) => p.storeId === store.id);

  return (
    <div className="mx-auto max-w-5xl px-4 py-4">
      <Dashboard store={store} products={products} categories={categories} plans={plans} />
    </div>
  );
}
