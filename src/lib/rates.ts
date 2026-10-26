import { cacheLife } from "next/cache";
import { currencies, fallbackRates, type CurrencyCode, type Rates } from "@/config/currencies";

// Servicio gratuito, sin clave. Se consulta como mucho una vez cada pocas horas.
const RATES_URL = "https://open.er-api.com/v6/latest/PEN";

/** Tipo de cambio desde el sol. Si el servicio falla, usa los valores de respaldo. */
export async function getRates(): Promise<Rates> {
  "use cache";
  let live: Rates | null = null;
  try {
    const res = await fetch(RATES_URL, { signal: AbortSignal.timeout(5000) });
    const data = (await res.json()) as { result?: string; rates?: Record<string, number>; time_last_update_unix?: number };
    if (res.ok && data.result === "success" && data.rates) {
      const rates = {} as Record<CurrencyCode, number>;
      for (const { code } of currencies) {
        const value = data.rates[code];
        rates[code] = typeof value === "number" && value > 0 ? value : fallbackRates.rates[code];
      }
      const updated = data.time_last_update_unix ? new Date(data.time_last_update_unix * 1000) : new Date();
      live = { rates, date: updated.toISOString().slice(0, 10), live: true };
    }
  } catch {
    // Sin conexión o respuesta inválida: seguimos con el respaldo.
  }
  if (live) {
    cacheLife("hours");
    return live;
  }
  // Reintentar pronto si falló.
  cacheLife("minutes");
  return fallbackRates;
}
