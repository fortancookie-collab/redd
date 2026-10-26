"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Link2, Send, Share2 } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { WhatsappIcon } from "./WhatsappIcon";

type Props = {
  /** Ruta de la página, ej. /es/product/p1 */
  path: string;
  title: string;
  /** Texto que acompaña al enlace. */
  text: string;
  className?: string;
};

/** En celulares abre el menú de compartir del teléfono; en PC muestra opciones. */
export function ShareButton({ path, title, text, className = "" }: Props) {
  const { dict } = useI18n();
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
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

  const url = () => `${window.location.origin}${path}`;

  const share = async () => {
    const touch = window.matchMedia("(pointer: coarse)").matches;
    if (touch && typeof navigator.share === "function") {
      try {
        await navigator.share({ title, text, url: url() });
        return;
      } catch (err) {
        // Si la persona cerró el menú del teléfono, no hacemos nada más.
        if (err instanceof DOMException && err.name === "AbortError") return;
      }
    }
    setOpen((v) => !v);
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url());
    } catch {
      // Sin permiso de portapapeles: no se puede copiar automáticamente.
    }
    setCopied(true);
    setTimeout(() => {
      setCopied(false);
      setOpen(false);
    }, 1500);
  };

  const enc = encodeURIComponent;
  const links = open
    ? [
        {
          label: "WhatsApp",
          href: `https://wa.me/?text=${enc(`${text}\n${url()}`)}`,
          icon: <WhatsappIcon className="size-5 text-whatsapp" />,
        },
        {
          label: "Facebook",
          href: `https://www.facebook.com/sharer/sharer.php?u=${enc(url())}`,
          icon: <span className="grid size-5 place-items-center rounded-full bg-[#1877f2] text-xs font-bold text-white">f</span>,
        },
        {
          label: "Telegram",
          href: `https://t.me/share/url?url=${enc(url())}&text=${enc(text)}`,
          icon: <Send className="size-5 text-[#229ed9]" aria-hidden />,
        },
      ]
    : [];

  return (
    <div ref={ref} className={`relative ${className}`}>
      <button
        type="button"
        onClick={share}
        aria-expanded={open}
        aria-label={dict.common.share}
        title={dict.common.share}
        className="grid size-11 place-items-center rounded-full border border-line bg-white text-ink transition hover:border-brand-200 hover:text-brand-600"
      >
        <Share2 className="size-5" aria-hidden />
      </button>
      {open && (
        <div className="absolute right-0 z-40 mt-2 w-56 overflow-hidden rounded-xl border border-line bg-white py-1 shadow-lg">
          {links.map((l) => (
            <a
              key={l.label}
              href={l.href}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setOpen(false)}
              className="flex items-center gap-3 px-4 py-2.5 text-sm hover:bg-brand-50"
            >
              {l.icon}
              {l.label}
            </a>
          ))}
          <button
            type="button"
            onClick={copy}
            className="flex w-full items-center gap-3 border-t border-line px-4 py-2.5 text-left text-sm hover:bg-brand-50"
          >
            {copied ? <Check className="size-5 text-success" aria-hidden /> : <Link2 className="size-5 text-muted" aria-hidden />}
            {copied ? dict.common.linkCopied : dict.common.copyLink}
          </button>
        </div>
      )}
    </div>
  );
}
