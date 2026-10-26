import { site, type Locale } from "@/config/site";
import type { Localized } from "@/lib/types";

/** Reemplaza {variables} en un texto. {site} siempre es el nombre de la plataforma. */
export function fmt(text: string, vars: Record<string, string | number> = {}): string {
  return text.replace(/\{(\w+)\}/g, (match, key: string) => {
    if (key === "site") return site.name;
    return key in vars ? String(vars[key]) : match;
  });
}

/** Elige el texto en el idioma pedido; si falta, usa chino, luego inglés. */
export function tr(value: Localized, locale: Locale): string {
  return value[locale] || value.zh || value.en || value.es || "";
}

export const intlLocale: Record<Locale, string> = {
  es: "es-419",
  zh: "zh-CN",
  en: "en-US",
  pt: "pt-BR",
};

export function formatNumber(value: number, locale: Locale): string {
  return new Intl.NumberFormat(intlLocale[locale]).format(value);
}

export function formatCompact(value: number, locale: Locale): string {
  return new Intl.NumberFormat(intlLocale[locale], { notation: "compact" }).format(value);
}

/** Precio en soles: "S/ 19.50". */
export function formatPen(value: number, locale: Locale): string {
  const digits = Number.isInteger(value) ? 0 : 2;
  return `S/ ${new Intl.NumberFormat(intlLocale[locale], { minimumFractionDigits: digits, maximumFractionDigits: 2 }).format(value)}`;
}

export function formatPriceRange(min: number, max: number, locale: Locale): string {
  if (min === max) return formatPen(min, locale);
  return `${formatPen(min, locale)} – ${formatPen(max, locale)}`;
}

export function formatDate(iso: string, locale: Locale): string {
  return new Intl.DateTimeFormat(intlLocale[locale], { year: "numeric", month: "long" }).format(
    new Date(iso),
  );
}
