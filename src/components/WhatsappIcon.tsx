// Ícono simple de burbuja con teléfono (estilo WhatsApp), sin usar el logo oficial.
export function WhatsappIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
      <path
        d="M3.5 20.5l1.3-3.9A8.5 8.5 0 1 1 8 19.6z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M9.3 8.3c.2-.4.6-.5.9-.3l.9 1.3c.2.3.2.6-.1.9l-.5.5c.4.9 1.2 1.7 2.1 2.1l.5-.5c.3-.3.6-.3.9-.1l1.3.9c.3.2.4.6.1.9-.6.9-1.6 1.2-2.6.8a7.4 7.4 0 0 1-4.1-4.1c-.3-.9 0-1.8.6-2.4z"
        fill="currentColor"
      />
    </svg>
  );
}
