"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { Locale } from "@/config/site";
import type { Dictionary } from "./dictionaries";

type I18n = { locale: Locale; dict: Dictionary };

const I18nContext = createContext<I18n | null>(null);

export function I18nProvider({
  locale,
  dict,
  children,
}: I18n & { children: ReactNode }) {
  return <I18nContext.Provider value={{ locale, dict }}>{children}</I18nContext.Provider>;
}

/** Textos e idioma actual dentro de componentes del navegador. */
export function useI18n(): I18n {
  const value = useContext(I18nContext);
  if (!value) throw new Error("useI18n debe usarse dentro de I18nProvider");
  return value;
}
