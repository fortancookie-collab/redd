"use client";

import { Globe, Check } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { currencies } from "@/config/currencies";
import { localeNames, locales } from "@/config/site";
import { useI18n } from "@/i18n/client";
import { fmt, intlLocale } from "@/i18n/format";
import { useCurrency } from "./Currency";

/** Menú de idioma y moneda. */
export function LanguageSwitcher({ compact = false }: { compact?: boolean }) {
  const { locale, dict } = useI18n();
  const { currency, setCurrency, rates } = useCurrency();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  const currencyName = useMemo(() => {
    let names: Intl.DisplayNames | null = null;
    try {
      names = new Intl.DisplayNames([intlLocale[locale]], { type: "currency" });
    } catch {
      // Navegadores viejos: se muestra solo el código.
    }
    return (code: string) => names?.of(code) ?? code;
  }, [locale]);

  const ratesDate = new Intl.DateTimeFormat(intlLocale[locale], { day: "numeric", month: "long", timeZone: "UTC" }).format(
    new Date(`${rates.date}T12:00:00Z`),
  );

  // Cambia solo el primer segmento de la URL: /es/product/p1 → /zh/product/p1
  const rest = pathname.replace(/^\/[^/]+/, "");

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label={`${dict.common.language} · ${dict.common.currency}`}
        className="flex h-10 items-center gap-1.5 rounded-full px-2.5 text-sm font-medium text-ink hover:bg-surface"
      >
        <Globe className="size-5" aria-hidden />
        {!compact && <span>{localeNames[locale]} ·</span>}
        <span className="text-xs font-semibold">{currency}</span>
      </button>
      {open && (
        <div className="absolute right-0 z-50 mt-1 max-h-[75vh] w-60 overflow-y-auto rounded-xl border border-line bg-white py-1 shadow-lg">
          <p className="px-4 pb-1 pt-2 text-xs font-semibold uppercase text-muted">{dict.common.language}</p>
          <ul>
            {locales.map((l) => (
              <li key={l}>
                <Link
                  href={`/${l}${rest}`}
                  onClick={() => setOpen(false)}
                  hrefLang={l}
                  className="flex items-center justify-between px-4 py-2.5 text-sm hover:bg-brand-50"
                >
                  {localeNames[l]}
                  {l === locale && <Check className="size-4 text-brand-500" aria-hidden />}
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-1 border-t border-line px-4 pb-1 pt-3 text-xs font-semibold uppercase text-muted">
            {dict.common.currency}
          </p>
          <ul>
            {currencies.map((c) => (
              <li key={c.code}>
                <button
                  type="button"
                  onClick={() => {
                    setCurrency(c.code);
                    setOpen(false);
                  }}
                  aria-pressed={c.code === currency}
                  className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm hover:bg-brand-50"
                >
                  <span className="w-9 shrink-0 text-xs font-semibold text-muted">{c.code}</span>
                  <span className="min-w-0 flex-1 truncate first-letter:uppercase">{currencyName(c.code)}</span>
                  {c.code === currency && <Check className="size-4 shrink-0 text-brand-500" aria-hidden />}
                </button>
              </li>
            ))}
          </ul>
          <p className="border-t border-line px-4 py-2.5 text-xs text-muted">{fmt(dict.common.ratesNote, { date: ratesDate })}</p>
        </div>
      )}
    </div>
  );
}
