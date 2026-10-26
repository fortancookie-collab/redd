import { lang } from "next/root-params";
import { notFound } from "next/navigation";
import { isLocale, type Locale } from "@/config/site";
import type es from "./dictionaries/es.json";

export type Dictionary = typeof es;

const loaders: Record<Locale, () => Promise<Dictionary>> = {
  es: () => import("./dictionaries/es.json").then((m) => m.default),
  zh: () => import("./dictionaries/zh.json").then((m) => m.default),
  en: () => import("./dictionaries/en.json").then((m) => m.default),
  pt: () => import("./dictionaries/pt.json").then((m) => m.default),
};

/** Idioma de la URL actual (/es, /zh, /en, /pt). Solo en el servidor. */
export async function getLocale(): Promise<Locale> {
  const value = await lang();
  if (!isLocale(value)) notFound();
  return value;
}

/** Textos del idioma de la URL actual. Solo en el servidor. */
export async function getDictionary(): Promise<Dictionary> {
  return loaders[await getLocale()]();
}

export async function getDictionaryFor(locale: Locale): Promise<Dictionary> {
  return loaders[locale]();
}
