// Acceso a datos de la web pública.
// Hoy lee los datos de ejemplo; al conectar Supabase solo cambia este archivo.
import { categories, plans, products, stores } from "./mock-data";
import type { Category, Plan, Product, Store } from "./types";

export type SortKey = "relevance" | "newest" | "price-asc" | "price-desc" | "popular";

export type ProductQuery = {
  q?: string;
  category?: string;
  storeId?: string;
  minPrice?: number;
  maxPrice?: number;
  sort?: SortKey;
  limit?: number;
  excludeId?: string;
};

const activeStoreIds = () => new Set(stores.filter((s) => s.status === "active").map((s) => s.id));

/** Productos visibles al público: aprobados y de tiendas activas. */
function publicProducts(): Product[] {
  const active = activeStoreIds();
  return products.filter((p) => p.status === "approved" && active.has(p.storeId));
}

function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");
}

function matches(product: Product, q: string): number {
  const store = stores.find((s) => s.id === product.storeId);
  const category = categories.find((c) => c.slug === product.category);
  const haystack = normalize(
    [
      ...Object.values(product.title),
      store?.name,
      store?.nameZh,
      ...(category ? Object.values(category.name) : []),
    ].join(" "),
  );
  const terms = normalize(q).split(/\s+/).filter(Boolean);
  if (terms.length === 0) return 1;
  // Puntaje simple: cuántas palabras de la búsqueda aparecen.
  return terms.filter((term) => haystack.includes(term)).length / terms.length;
}

// Planes más altos aparecen primero cuando el orden es "relevancia".
const planWeight: Record<Store["plan"], number> = { premium: 3, pro: 2, basic: 1 };

export async function getProducts(query: ProductQuery = {}): Promise<Product[]> {
  let list = publicProducts();
  const scores = new Map<string, number>();

  if (query.q?.trim()) {
    for (const p of list) scores.set(p.id, matches(p, query.q));
    list = list.filter((p) => (scores.get(p.id) ?? 0) > 0);
  }
  if (query.category) list = list.filter((p) => p.category === query.category);
  if (query.storeId) list = list.filter((p) => p.storeId === query.storeId);
  if (query.excludeId) list = list.filter((p) => p.id !== query.excludeId);
  if (query.minPrice != null) list = list.filter((p) => p.priceMax >= query.minPrice!);
  if (query.maxPrice != null) list = list.filter((p) => p.priceMin <= query.maxPrice!);

  const storePlan = (p: Product) => planWeight[stores.find((s) => s.id === p.storeId)?.plan ?? "basic"];
  const sorters: Record<SortKey, (a: Product, b: Product) => number> = {
    relevance: (a, b) =>
      (scores.get(b.id) ?? 0) - (scores.get(a.id) ?? 0) ||
      storePlan(b) - storePlan(a) ||
      b.views - a.views,
    newest: (a, b) => b.createdAt.localeCompare(a.createdAt),
    "price-asc": (a, b) => a.priceMin - b.priceMin,
    "price-desc": (a, b) => b.priceMin - a.priceMin,
    popular: (a, b) => b.contacts - a.contacts,
  };
  list = [...list].sort(sorters[query.sort ?? "relevance"]);

  return query.limit ? list.slice(0, query.limit) : list;
}

export async function getFeaturedProducts(limit = 8): Promise<Product[]> {
  const list = await getProducts({ sort: "relevance" });
  // Primero los destacados (pagados); si faltan, se completa con los más vistos.
  const featured = list.filter((p) => p.featured);
  const rest = list.filter((p) => !p.featured).sort((a, b) => b.views - a.views);
  return [...featured, ...rest].slice(0, limit);
}

export async function getNewProducts(limit = 12): Promise<Product[]> {
  return getProducts({ sort: "newest", limit });
}

export async function getProduct(id: string): Promise<Product | null> {
  return publicProducts().find((p) => p.id === id) ?? null;
}

export async function getProductsByIds(ids: string[]): Promise<Product[]> {
  const all = publicProducts();
  return ids.map((id) => all.find((p) => p.id === id)).filter((p): p is Product => !!p);
}

export async function getStores(): Promise<Store[]> {
  return stores
    .filter((s) => s.status === "active")
    .sort((a, b) => planWeight[b.plan] - planWeight[a.plan] || b.followers - a.followers);
}

export async function getStore(slug: string): Promise<Store | null> {
  return stores.find((s) => s.slug === slug && s.status === "active") ?? null;
}

export async function getStoreById(id: string): Promise<Store | null> {
  return stores.find((s) => s.id === id) ?? null;
}

/** Tiendas por ID, para mostrar el nombre en las tarjetas de producto. */
export async function getStoresMap(): Promise<Record<string, Store>> {
  return Object.fromEntries(stores.map((s) => [s.id, s]));
}

export async function getStoreProductCount(storeId: string): Promise<number> {
  return publicProducts().filter((p) => p.storeId === storeId).length;
}

export async function getCategories(): Promise<Category[]> {
  return categories;
}

export async function getCategory(slug: string): Promise<Category | null> {
  return categories.find((c) => c.slug === slug) ?? null;
}

export async function getPlans(): Promise<Plan[]> {
  return plans;
}

/**
 * Todo (incluye pendientes y suspendidos) para los paneles de la demo.
 * IMPORTANTE: con la base de datos real esto debe protegerse en el servidor (solo admin / dueño).
 */
export async function getAllStoresForPanel(): Promise<Store[]> {
  return stores;
}

export async function getAllProductsForPanel(): Promise<Product[]> {
  return products;
}

/** IDs para generar las páginas por adelantado. */
export async function getAllProductIds(): Promise<string[]> {
  return publicProducts().map((p) => p.id);
}

export async function getAllStoreSlugs(): Promise<string[]> {
  return stores.filter((s) => s.status === "active").map((s) => s.slug);
}
