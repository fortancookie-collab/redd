// Los precios se guardan y se muestran en soles (PEN).
// Si el visitante elige otra moneda en el menú del globo, se agrega un aproximado.

export const currencies = [
  { code: "PEN", symbol: "S/", decimals: 2 },
  { code: "USD", symbol: "US$", decimals: 2 },
  { code: "EUR", symbol: "€", decimals: 2 },
  { code: "MXN", symbol: "MX$", decimals: 2 },
  { code: "COP", symbol: "COL$", decimals: 0 },
  { code: "CLP", symbol: "CLP$", decimals: 0 },
  { code: "ARS", symbol: "AR$", decimals: 0 },
  { code: "BRL", symbol: "R$", decimals: 2 },
  { code: "BOB", symbol: "Bs", decimals: 2 },
  { code: "UYU", symbol: "$U", decimals: 2 },
  { code: "PYG", symbol: "₲", decimals: 0 },
  { code: "DOP", symbol: "RD$", decimals: 2 },
  { code: "GTQ", symbol: "Q", decimals: 2 },
] as const;

export type CurrencyCode = (typeof currencies)[number]["code"];
export const defaultCurrency: CurrencyCode = "PEN";

export function isCurrency(value: unknown): value is CurrencyCode {
  return currencies.some((c) => c.code === value);
}

/** Cuántas unidades de cada moneda vale 1 sol. */
export type Rates = { rates: Record<CurrencyCode, number>; date: string; live: boolean };

// Respaldo si el servicio de tipo de cambio no responde (valores del 25 de octubre de 2026).
export const fallbackRates: Rates = {
  date: "2026-10-25",
  live: false,
  rates: {
    PEN: 1,
    USD: 0.2905,
    EUR: 0.2596,
    MXN: 5.425,
    COP: 923.6,
    CLP: 286,
    ARS: 443.9,
    BRL: 1.471,
    BOB: 3.41,
    UYU: 11.66,
    PYG: 1666,
    DOP: 17.84,
    GTQ: 2.221,
  },
};
