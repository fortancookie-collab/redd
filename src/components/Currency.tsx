"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";
import { currencies, defaultCurrency, isCurrency, type CurrencyCode, type Rates } from "@/config/currencies";
import { useI18n } from "@/i18n/client";
import { fmt, intlLocale } from "@/i18n/format";
import { useLocalState } from "@/lib/local-store";

type CurrencyState = {
  currency: CurrencyCode;
  setCurrency: (code: CurrencyCode) => void;
  rates: Rates;
  /** Convierte soles a la moneda elegida, con su símbolo. */
  format: (pen: number) => string;
};

const CurrencyContext = createContext<CurrencyState | null>(null);

export function CurrencyProvider({ rates, children }: { rates: Rates; children: ReactNode }) {
  const { locale } = useI18n();
  // Clave nueva: así se olvidan las monedas elegidas antes y todos arrancan en soles.
  const [stored, setStored] = useLocalState<CurrencyCode | null>("vt:currency-v2", null);
  // Siempre arranca en soles; el visitante puede elegir otra en el menú del globo.
  const currency: CurrencyCode = isCurrency(stored) ? stored : defaultCurrency;

  const value = useMemo<CurrencyState>(() => {
    const info = currencies.find((c) => c.code === currency) ?? currencies[0];
    const rate = rates.rates[info.code];
    return {
      currency,
      setCurrency: setStored,
      rates,
      format: (pen) => {
        const amount = pen * rate;
        const digits = amount >= 100 ? 0 : info.decimals;
        const number = new Intl.NumberFormat(intlLocale[locale], {
          minimumFractionDigits: digits,
          maximumFractionDigits: digits,
        }).format(amount);
        return `${info.symbol} ${number}`;
      },
    };
  }, [currency, rates, locale, setStored]);

  return <CurrencyContext.Provider value={value}>{children}</CurrencyContext.Provider>;
}

export function useCurrency(): CurrencyState {
  const value = useContext(CurrencyContext);
  if (!value) throw new Error("useCurrency debe usarse dentro de CurrencyProvider");
  return value;
}

/** "≈ US$ 5.65" — aproximado en otra moneda. No muestra nada si el visitante usa soles. */
export function LocalPrice({ pen, max, className }: { pen: number; max?: number; className?: string }) {
  const { dict } = useI18n();
  const { currency, format } = useCurrency();
  if (currency === defaultCurrency) return null;
  const value = max != null && max !== pen ? `${format(pen)} – ${format(max)}` : format(pen);
  return <span className={className}>{fmt(dict.common.approx, { value })}</span>;
}
