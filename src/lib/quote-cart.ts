import { getLang, t, translateProductText, type Lang } from './i18n';

export const CART_STORAGE_KEY = 'redd_quote_cart_v1';
export const CART_NOTE_KEY = 'redd_quote_note_v1';

export interface QuoteCartItem {
  code: string;
  name: string;
  pcs?: number | null;
  thumb?: string;
  qty: number;
}

export interface QuoteCartTotals {
  models: number;
  boxes: number;
  totalPcs: number;
}

function emitCartChange(items: QuoteCartItem[]): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent('redd:cartchange', { detail: items }));
}

export function getCart(): QuoteCartItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((it): it is QuoteCartItem => Boolean(it && typeof it.code === 'string' && it.code.trim()))
      .map((it) => ({
        code: it.code.trim().toUpperCase(),
        name: typeof it.name === 'string' ? it.name : '',
        pcs: typeof it.pcs === 'number' && Number.isFinite(it.pcs) && it.pcs > 0 ? Math.round(it.pcs) : null,
        thumb: typeof it.thumb === 'string' ? it.thumb : '',
        qty: Math.max(1, Math.min(999, Math.round(Number(it.qty) || 1))),
      }));
  } catch {
    return [];
  }
}

export function saveCart(items: QuoteCartItem[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignorar errores de cuota o modo privado
  }
  emitCartChange(items);
}

export function getCartNote(): string {
  if (typeof window === 'undefined') return '';
  try {
    return localStorage.getItem(CART_NOTE_KEY) ?? '';
  } catch {
    return '';
  }
}

export function setCartNote(note: string): void {
  if (typeof window === 'undefined') return;
  try {
    if (note) {
      localStorage.setItem(CART_NOTE_KEY, note);
    } else {
      localStorage.removeItem(CART_NOTE_KEY);
    }
  } catch {
    // Ignorar errores de almacenamiento
  }
  emitCartChange(getCart());
}

export function addToCart(item: Omit<QuoteCartItem, 'qty'>, qty = 1): QuoteCartItem[] {
  const code = item.code.trim().toUpperCase();
  if (!code) return getCart();
  const safeQty = Math.max(1, Math.min(999, Math.round(Number(qty) || 1)));
  const items = getCart();
  const idx = items.findIndex((it) => it.code.toUpperCase() === code);

  if (idx >= 0) {
    const existing = items[idx];
    items[idx] = {
      ...existing,
      name: existing.name || item.name || '',
      pcs: existing.pcs ?? (item.pcs && item.pcs > 0 ? Math.round(item.pcs) : null),
      thumb: existing.thumb || item.thumb || '',
      qty: Math.min(999, existing.qty + safeQty),
    };
  } else {
    items.push({
      code,
      name: item.name || '',
      pcs: item.pcs && item.pcs > 0 ? Math.round(item.pcs) : null,
      thumb: item.thumb || '',
      qty: safeQty,
    });
  }

  saveCart(items);
  return items;
}

export function setCartQty(code: string, qty: number): QuoteCartItem[] {
  const normCode = code.trim().toUpperCase();
  const items = getCart();
  const rounded = Math.round(Number(qty) || 0);
  if (rounded <= 0) {
    const next = items.filter((it) => it.code.toUpperCase() !== normCode);
    saveCart(next);
    return next;
  }
  const safeQty = Math.max(1, Math.min(999, rounded));
  const next = items.map((it) =>
    it.code.toUpperCase() === normCode ? { ...it, qty: safeQty } : it,
  );
  saveCart(next);
  return next;
}

export function removeFromCart(code: string): QuoteCartItem[] {
  const normCode = code.trim().toUpperCase();
  const next = getCart().filter((it) => it.code.toUpperCase() !== normCode);
  saveCart(next);
  return next;
}

export function clearCart(): QuoteCartItem[] {
  saveCart([]);
  return [];
}

export function getCartTotals(items: QuoteCartItem[] = getCart()): QuoteCartTotals {
  let boxes = 0;
  let totalPcs = 0;
  for (const it of items) {
    boxes += it.qty;
    if (it.pcs && it.pcs > 0) {
      totalPcs += it.pcs * it.qty;
    }
  }
  return {
    models: items.length,
    boxes,
    totalPcs,
  };
}

export function buildCartWhatsAppMessage(
  items: QuoteCartItem[],
  note = '',
  lang: Lang = getLang(),
): string {
  if (!items.length) {
    return t('wa.general', undefined, lang);
  }

  const isEn = lang === 'en';
  const boxWord = (n: number) => t(n === 1 ? 'cart.boxOne' : 'cart.boxMany', undefined, lang);
  const modelWord = (n: number) => t(n === 1 ? 'cart.modelOne' : 'cart.modelMany', undefined, lang);

  const lines = items.map((it, idx) => {
    const locName = it.name ? translateProductText(it.name, lang) : '';
    const titlePart = locName ? `${it.code} — ${locName}` : it.code;
    const pcsPart = it.pcs && it.pcs > 0 ? ` (${it.pcs} ${isEn ? 'PCS/box' : 'PCS/caja'})` : '';
    return `${idx + 1}. ${titlePart} · ${it.qty} ${boxWord(it.qty)}${pcsPart}`;
  });

  const totals = getCartTotals(items);
  const pcsTotalPart = totals.totalPcs > 0 ? ` (~${totals.totalPcs.toLocaleString()} PCS)` : '';
  const header = isEn
    ? 'Hello REDD, I would like to quote the following list:'
    : 'Hola REDD, quiero cotizar la siguiente lista:';
  const totalLine = `Total: ${totals.models} ${modelWord(totals.models)} · ${totals.boxes} ${boxWord(totals.boxes)}${pcsTotalPart}`;

  const cleanNote = note.trim();
  const noteLine = cleanNote ? `\n${isEn ? 'Note' : 'Nota'}: ${cleanNote}` : '';

  return `${header}\n\n${lines.join('\n')}\n\n${totalLine}${noteLine}`;
}

export function buildCartWhatsAppUrl(
  items: QuoteCartItem[],
  note = '',
  lang: Lang = getLang(),
  waNumber?: string,
): string {
  const activeWa =
    waNumber ||
    (typeof window !== 'undefined' && window.__REDD?.WA) ||
    '8619550553332';
  const msg = buildCartWhatsAppMessage(items, note, lang);
  return `https://wa.me/${activeWa}?text=${encodeURIComponent(msg)}`;
}
