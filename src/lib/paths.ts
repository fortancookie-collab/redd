import type { Locale } from "@/config/site";

/** Arma un enlace con el idioma delante: href("es", "/search") → "/es/search". */
export function href(locale: Locale, path = ""): string {
  return `/${locale}${path === "/" ? "" : path}`;
}

export const paths = {
  home: "/",
  search: "/search",
  stores: "/stores",
  favorites: "/favorites",
  sell: "/sell",
  login: "/login",
  register: "/register",
  dashboard: "/dashboard",
  admin: "/admin",
  categories: "/categories",
  product: (id: string) => `/product/${id}`,
  store: (slug: string) => `/store/${slug}`,
  category: (slug: string) => `/category/${slug}`,
};
