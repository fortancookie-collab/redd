// ───────────────────────────────────────────────────────────
//  CAMBIA AQUÍ TUS DATOS DE CONTACTO
// ───────────────────────────────────────────────────────────
// Número de WhatsApp con código de país y SIN "+" ni espacios.
// Ejemplo Perú: "51987654321"  ·  Colombia: "573001234567"
export const WHATSAPP_NUMBER = '8619550553332';

export const BRAND = 'REDD';

export const waLink = (message: string) =>
  `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;

export const CATEGORIES = [
  { id: 'cargadores', label: 'Cargadores' },
  { id: 'cables', label: 'Cables' },
  { id: 'audifonos', label: 'Audífonos' },
] as const;
