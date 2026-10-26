"use client";

import { useI18n } from "@/i18n/client";
import { DEMO_STORE_ID } from "@/lib/demo";
import { useContactClicks, useDemoStorePatch } from "@/lib/local-store";
import { WhatsappIcon } from "./WhatsappIcon";

type Props = {
  productId: string;
  storeId: string;
  /** Número con código de país. Si no hay, el botón no aparece. */
  whatsapp?: string;
  /** Mensaje ya armado en el idioma del visitante. */
  message: string;
  /** El mismo mensaje en español, el idioma de los comerciantes. */
  messageStore: string;
  /** Enlace completo a la página, para que el comerciante sepa de qué producto le hablan. */
  url: string;
  className?: string;
};

/** Solo dígitos: "+86 138-0000 0000" → "8613800000000". */
export function whatsappDigits(value: string | undefined) {
  return (value ?? "").replace(/\D/g, "");
}

export function ContactWhatsapp({ productId, storeId, whatsapp, message, messageStore, url, className = "" }: Props) {
  const { locale, dict } = useI18n();
  const [, setClicks] = useContactClicks();
  const [demoPatch] = useDemoStorePatch();

  // En la demo, el comerciante de prueba puede cambiar su número desde el panel.
  const number = whatsappDigits(storeId === DEMO_STORE_ID && demoPatch.whatsapp !== undefined ? demoPatch.whatsapp : whatsapp);
  if (number.length < 8) return null;

  // Si el comprador escribe en otro idioma, va también en español para el comerciante.
  const text = locale === "es" ? `${message}\n${url}` : `${messageStore}\n\n${message}\n${url}`;

  return (
    <a
      href={`https://wa.me/${number}?text=${encodeURIComponent(text)}`}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => setClicks((prev) => ({ ...prev, [productId]: (prev[productId] ?? 0) + 1 }))}
      className={`flex h-12 min-w-0 items-center justify-center gap-2 rounded-full bg-whatsapp px-4 font-semibold text-white shadow-sm transition hover:bg-whatsapp-dark max-[359px]:gap-1 max-[359px]:px-2 max-[359px]:text-sm sm:px-6 ${className}`}
    >
      <WhatsappIcon className="size-6 shrink-0 max-[359px]:size-5" />
      <span className="truncate">{dict.common.contactWhatsapp}</span>
    </a>
  );
}
