import { animate } from 'motion';
import { getLang, t, translateProductText } from '../lib/i18n';
import {
  addToCart,
  buildCartWhatsAppUrl,
  clearCart,
  getCart,
  getCartNote,
  getCartTotals,
  removeFromCart,
  setCartNote,
  setCartQty,
  type QuoteCartItem,
} from '../lib/quote-cart';
import { withBase } from '../lib/url';

const EASE = [0.16, 1, 0.3, 1] as const;
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = (s: string) =>
  s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

let toastTimer: number | undefined;
let closingDrawer = false;
let initialized = false;

function formatTotalsLine(items: QuoteCartItem[]): string {
  const lang = getLang();
  const { models, boxes, totalPcs } = getCartTotals(items);
  const modelWord = t(models === 1 ? 'cart.modelOne' : 'cart.modelMany', undefined, lang);
  const boxWord = t(boxes === 1 ? 'cart.boxOne' : 'cart.boxMany', undefined, lang);
  const pcsPart = totalPcs > 0 ? ` · ~${totalPcs.toLocaleString()} PCS` : '';
  return `${models} ${modelWord} · ${boxes} ${boxWord}${pcsPart}`;
}

function lookupProductMeta(rawCode: string, datalist?: HTMLDataListElement | null) {
  const code = rawCode.trim().toUpperCase();
  const live = window.__REDD?.PRODUCTS ?? window.__REDD?.SEED ?? [];
  const found = live.find((p) => p.code.toUpperCase() === code);
  if (found) {
    return {
      code: found.code,
      name: found.name || '',
      pcs: found.pcs ?? null,
      thumb:
        found.thumbUrl ||
        found.thumbPath ||
        found.imageUrl ||
        found.imagePath ||
        withBase(`/img/${found.code}-s.webp`),
    };
  }

  if (datalist) {
    const opt = Array.from(datalist.options).find((o) => o.value.toUpperCase() === code);
    if (opt) {
      const label = opt.textContent || '';
      const sep = label.indexOf('·');
      const name = sep >= 0 ? label.slice(sep + 1).trim() : '';
      return { code, name, pcs: null, thumb: '' };
    }
  }

  return { code, name: '', pcs: null, thumb: '' };
}

export function showCartToast(code: string): void {
  const toast = document.getElementById('cartToast') as HTMLElement | null;
  const text = document.getElementById('cartToastText') as HTMLElement | null;
  if (!toast || !text) return;

  text.textContent = t('cart.toastAdded', { code: code.toUpperCase() });
  toast.hidden = false;
  toast.classList.remove('is-show');
  // Reiniciar transición si se añade seguido
  void toast.offsetWidth;
  toast.classList.add('is-show');

  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    toast.classList.remove('is-show');
    window.setTimeout(() => {
      if (!toast.classList.contains('is-show')) toast.hidden = true;
    }, 280);
  }, 3200);
}

export function openCartDrawer(): void {
  const drawer = document.getElementById('cartDrawer') as HTMLDialogElement | null;
  if (!drawer || drawer.open) return;

  refreshQuoteCartUI();
  drawer.showModal();
  const inner = drawer.querySelector<HTMLElement>('.cart-drawer-body');
  if (inner) inner.scrollTop = 0;

  if (!reduced()) {
    const mobile = matchMedia('(max-width: 560px)').matches;
    const anim = animate(drawer, mobile ? { y: ['100%', '0%'] } : { x: ['100%', '0%'] }, {
      duration: 0.42,
      ease: EASE,
    });
    anim.finished
      .then(() => {
        if (drawer.open && !closingDrawer) drawer.style.transform = '';
      })
      .catch(() => {});
  }
}

async function closeCartDrawer(): Promise<void> {
  const drawer = document.getElementById('cartDrawer') as HTMLDialogElement | null;
  if (!drawer || !drawer.open || closingDrawer) return;
  closingDrawer = true;

  if (!reduced()) {
    const mobile = matchMedia('(max-width: 560px)').matches;
    try {
      await animate(drawer, mobile ? { y: '100%' } : { x: '100%' }, {
        duration: 0.28,
        ease: [0.5, 0, 0.75, 0],
      });
    } catch {}
  }

  drawer.close();
  drawer.style.transform = '';
  closingDrawer = false;
}

function renderDrawerItems(items: QuoteCartItem[], note: string): void {
  const lang = getLang();
  const listEl = document.getElementById('cartItems') as HTMLUListElement | null;
  const emptyEl = document.getElementById('cartEmpty') as HTMLElement | null;
  const footEl = document.getElementById('cartFoot') as HTMLElement | null;
  const metaEl = document.getElementById('cartHeadMeta') as HTMLElement | null;
  const summaryEl = document.getElementById('cartSummary') as HTMLElement | null;
  const waBtn = document.getElementById('cartWaBtn') as HTMLAnchorElement | null;
  const noteInput = document.getElementById('cartNote') as HTMLInputElement | null;

  const isEmpty = items.length === 0;
  if (emptyEl) emptyEl.hidden = !isEmpty;
  if (footEl) footEl.hidden = isEmpty;
  if (metaEl) metaEl.textContent = isEmpty ? '' : formatTotalsLine(items);
  if (summaryEl) summaryEl.textContent = isEmpty ? '' : formatTotalsLine(items);

  if (noteInput && document.activeElement !== noteInput && noteInput.value !== note) {
    noteInput.value = note;
  }

  if (waBtn) {
    waBtn.href = buildCartWhatsAppUrl(items, note, lang);
  }

  if (!listEl) return;
  if (isEmpty) {
    listEl.innerHTML = '';
    return;
  }

  listEl.innerHTML = items
    .map((it) => {
      const locName = it.name ? translateProductText(it.name, lang) : '';
      const pcsLine =
        it.pcs && it.pcs > 0 ? `<small class="cart-item-pcs">${it.pcs} PCS / ${t('cart.boxOne', undefined, lang)}</small>` : '';
      const thumbHtml = it.thumb
        ? `<img src="${esc(it.thumb)}" alt="${esc(it.code)}" width="56" height="56" loading="lazy" />`
        : `<span class="cart-item-fallback" aria-hidden="true">${esc(it.code.slice(0, 2))}</span>`;

      return `
        <li class="cart-item" data-code="${esc(it.code)}">
          <div class="cart-item-media">${thumbHtml}</div>
          <div class="cart-item-info">
            <b class="cart-item-code">${esc(it.code)}</b>
            ${locName ? `<span class="cart-item-name">${esc(locName)}</span>` : ''}
            ${pcsLine}
          </div>
          <div class="cart-item-controls">
            <div class="cart-stepper" role="group" aria-label="${esc(t('cart.boxesLabel', undefined, lang))}">
              <button type="button" data-cart-dec="${esc(it.code)}" aria-label="-">−</button>
              <span>${it.qty}</span>
              <button type="button" data-cart-inc="${esc(it.code)}" aria-label="+">+</button>
            </div>
            <button
              type="button"
              class="cart-remove"
              data-cart-rm="${esc(it.code)}"
              aria-label="${esc(t('cart.removeAria', { code: it.code }, lang))}"
              title="${esc(t('cart.removeAria', { code: it.code }, lang))}"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/></svg>
            </button>
          </div>
        </li>
      `;
    })
    .join('');
}

function renderClosingCarts(items: QuoteCartItem[], note: string): void {
  const lang = getLang();
  const totals = getCartTotals(items);
  const waUrl = buildCartWhatsAppUrl(items, note, lang);

  document.querySelectorAll<HTMLElement>('[data-closing-cart]').forEach((box) => {
    const emptyPanel = box.querySelector<HTMLElement>('[data-cc-empty]');
    const filledPanel = box.querySelector<HTMLElement>('[data-cc-filled]');
    const hasItems = items.length > 0;

    if (emptyPanel) emptyPanel.hidden = hasItems;
    if (filledPanel) filledPanel.hidden = !hasItems;
    if (!hasItems) return;

    const badge = box.querySelector<HTMLElement>('[data-cc-badge]');
    if (badge) badge.textContent = String(totals.boxes);

    const listEl = box.querySelector<HTMLUListElement>('[data-cc-list]');
    const shown = items.slice(0, 4);
    if (listEl) {
      listEl.innerHTML = shown
        .map((it) => {
          const locName = it.name ? translateProductText(it.name, lang) : '';
          return `
            <li class="cc-row" data-code="${esc(it.code)}">
              <div class="cc-row-txt">
                <b>${esc(it.code)}</b>
                ${locName ? `<span>${esc(locName)}</span>` : ''}
              </div>
              <div class="cc-row-actions">
                <div class="cart-stepper cc-mini-stepper" role="group" aria-label="${esc(t('cart.boxesLabel', undefined, lang))}">
                  <button type="button" data-cart-dec="${esc(it.code)}" aria-label="-">−</button>
                  <span>${it.qty}</span>
                  <button type="button" data-cart-inc="${esc(it.code)}" aria-label="+">+</button>
                </div>
                <button
                  type="button"
                  class="cart-remove cc-row-rm"
                  data-cart-rm="${esc(it.code)}"
                  aria-label="${esc(t('cart.removeAria', { code: it.code }, lang))}"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>
                </button>
              </div>
            </li>
          `;
        })
        .join('');
    }

    const moreBtn = box.querySelector<HTMLButtonElement>('[data-cc-more]');
    if (moreBtn) {
      const remaining = items.length - shown.length;
      moreBtn.hidden = remaining <= 0;
      if (remaining > 0) {
        moreBtn.textContent = t('cart.moreItems', { n: remaining }, lang);
      }
    }

    const noteEl = box.querySelector<HTMLInputElement>('[data-cc-note]');
    if (noteEl && document.activeElement !== noteEl && noteEl.value !== note) {
      noteEl.value = note;
    }

    const waEl = box.querySelector<HTMLAnchorElement>('[data-cc-wa]');
    if (waEl) waEl.href = waUrl;
  });
}

function renderHeaderBadge(items: QuoteCartItem[], pulse = false): void {
  const badge = document.getElementById('cartBadge') as HTMLElement | null;
  if (!badge) return;
  const { boxes } = getCartTotals(items);
  badge.textContent = String(boxes);
  badge.hidden = boxes <= 0;

  if (pulse && boxes > 0 && !reduced()) {
    animate(badge, { scale: [1, 1.32, 1] }, { duration: 0.34, ease: EASE });
  }
}

export function refreshQuoteCartUI(pulse = false): void {
  const items = getCart();
  const note = getCartNote();
  renderHeaderBadge(items, pulse);
  renderDrawerItems(items, note);
  renderClosingCarts(items, note);
}

function handleCartActionClick(e: Event): void {
  const target = e.target as HTMLElement | null;
  if (!target) return;

  const incBtn = target.closest<HTMLButtonElement>('[data-cart-inc]');
  if (incBtn?.dataset.cartInc) {
    const code = incBtn.dataset.cartInc;
    const item = getCart().find((it) => it.code.toUpperCase() === code.toUpperCase());
    if (item) setCartQty(code, item.qty + 1);
    return;
  }

  const decBtn = target.closest<HTMLButtonElement>('[data-cart-dec]');
  if (decBtn?.dataset.cartDec) {
    const code = decBtn.dataset.cartDec;
    const item = getCart().find((it) => it.code.toUpperCase() === code.toUpperCase());
    if (item) setCartQty(code, item.qty - 1);
    return;
  }

  const rmBtn = target.closest<HTMLButtonElement>('[data-cart-rm]');
  if (rmBtn?.dataset.cartRm) {
    removeFromCart(rmBtn.dataset.cartRm);
  }
}

export function initQuoteCartUI(): void {
  if (initialized) {
    refreshQuoteCartUI();
    return;
  }
  initialized = true;

  const openBtn = document.getElementById('cartOpenBtn') as HTMLButtonElement | null;
  const drawer = document.getElementById('cartDrawer') as HTMLDialogElement | null;
  const closeBtn = document.getElementById('cartClose') as HTMLButtonElement | null;
  const browseBtn = document.getElementById('cartBrowseBtn') as HTMLAnchorElement | null;
  const clearBtn = document.getElementById('cartClearBtn') as HTMLButtonElement | null;
  const noteInput = document.getElementById('cartNote') as HTMLInputElement | null;
  const toastOpen = document.getElementById('cartToastOpen') as HTMLButtonElement | null;
  const itemsList = document.getElementById('cartItems') as HTMLElement | null;

  openBtn?.addEventListener('click', openCartDrawer);
  closeBtn?.addEventListener('click', closeCartDrawer);
  browseBtn?.addEventListener('click', closeCartDrawer);
  toastOpen?.addEventListener('click', () => {
    const toast = document.getElementById('cartToast');
    if (toast) {
      toast.classList.remove('is-show');
      toast.hidden = true;
    }
    const sheet = document.getElementById('sheet') as HTMLDialogElement | null;
    if (sheet?.open) sheet.close();
    openCartDrawer();
  });

  drawer?.addEventListener('cancel', (e) => {
    e.preventDefault();
    closeCartDrawer();
  });
  drawer?.addEventListener('click', (e) => {
    if (e.target === drawer) closeCartDrawer();
  });

  itemsList?.addEventListener('click', handleCartActionClick);
  clearBtn?.addEventListener('click', () => {
    setCartNote('');
    clearCart();
  });

  noteInput?.addEventListener('input', () => {
    setCartNote(noteInput.value);
  });

  // Delegación global para botones [data-open-cart] y acciones dentro de #contacto
  document.querySelectorAll<HTMLElement>('[data-closing-cart]').forEach((box) => {
    box.addEventListener('click', (e) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (target.closest('[data-open-cart]')) {
        openCartDrawer();
        return;
      }
      handleCartActionClick(e);
    });

    const noteEl = box.querySelector<HTMLInputElement>('[data-cc-note]');
    noteEl?.addEventListener('input', () => {
      setCartNote(noteEl.value);
    });

    const form = box.querySelector<HTMLFormElement>('form[data-cc-quickadd]');
    const qtyEl = box.querySelector<HTMLElement>('[data-cc-qty]');
    const minusBtn = box.querySelector<HTMLButtonElement>('[data-cc-qty-minus]');
    const plusBtn = box.querySelector<HTMLButtonElement>('[data-cc-qty-plus]');
    const input = form?.querySelector<HTMLInputElement>('input[name="model"]');
    const datalist = form?.querySelector<HTMLDataListElement>('datalist[data-cq-codes]');

    let pendingQty = 1;
    const syncQty = () => {
      if (qtyEl) qtyEl.textContent = String(pendingQty);
    };
    minusBtn?.addEventListener('click', () => {
      pendingQty = Math.max(1, pendingQty - 1);
      syncQty();
    });
    plusBtn?.addEventListener('click', () => {
      pendingQty = Math.min(999, pendingQty + 1);
      syncQty();
    });

    form?.addEventListener('submit', (e) => {
      e.preventDefault();
      const raw = input?.value.trim() || '';
      if (!raw) {
        input?.focus();
        return;
      }
      const meta = lookupProductMeta(raw, datalist);
      addToCart(meta, pendingQty);
      showCartToast(meta.code);
      if (input) input.value = '';
      pendingQty = 1;
      syncQty();
    });
  });

  window.addEventListener('redd:cartchange', () => {
    refreshQuoteCartUI(true);
  });
  window.addEventListener('redd:langchange', () => {
    refreshQuoteCartUI(false);
  });

  refreshQuoteCartUI(false);
}
