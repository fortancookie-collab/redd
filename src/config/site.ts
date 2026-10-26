// Nombre de la plataforma. Cambiarlo aquí lo cambia en toda la web.
export const site = {
  name: "REDD",
  // Dirección pública de la web (para enlaces de WhatsApp y vistas previas al compartir).
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://redd-redd.a21kvf.easypanel.host",
  supportEmail: "hola@redd.example",
};

export const locales = ["es", "zh", "en", "pt"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "es";

export const localeNames: Record<Locale, string> = {
  es: "Español",
  zh: "中文",
  en: "English",
  pt: "Português",
};

export function isLocale(value: string): value is Locale {
  return (locales as readonly string[]).includes(value);
}
