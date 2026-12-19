import { animate, inView, stagger } from 'motion';
import PhotoSwipe, { type SlideData } from 'photoswipe';
import 'photoswipe/style.css';
import {
  DEFAULT_SITE_SETTINGS,
  categoryHref,
  type CategoryRecord,
  type SiteSettingsRecord,
  type TagRecord,
} from '../lib/cms-defaults';
import { CAT_LABEL } from '../lib/format';
import { getLang, t, translateProductText } from '../lib/i18n';
import {
  formatUsd,
  loadCategories,
  loadProducts,
  loadSiteSettings,
  loadTags,
  sanitizeHexColor,
  submitLead,
  type CatalogProduct,
} from '../lib/store';
import { withBase } from '../lib/url';
import { addToCart, getCart } from '../lib/quote-cart';
import { initEarlyAccessForms } from './early-access';
import { showCartToast } from './quote-cart-ui';

const params = new URLSearchParams(location.search);
let activeCatSlug = window.__REDD.CAT_ID || params.get('cat') || 'cargadores';
const SEED = window.__REDD.SEED ?? [];

let waNumber = window.__REDD.WA;
let allCategories: CategoryRecord[] = [];
let allTags: TagRecord[] = [];
let siteSettings: SiteSettingsRecord = { ...DEFAULT_SITE_SETTINGS };
let currentProducts: CatalogProduct[] = [];

const $ = <T extends HTMLElement>(s: string, r: ParentNode = document) => r.querySelector(s) as T;
const $$ = <T extends HTMLElement>(s: string, r: ParentNode = document) =>
  Array.from(r.querySelectorAll(s)) as T[];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
const EASE = [0.16, 1, 0.3, 1] as const;
const wa = (msg: string) => `https://wa.me/${waNumber}?text=${encodeURIComponent(msg)}`;
const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const esc = (s: string) =>
  s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const HEX = '100,45 75,88 25,88 0,45 25,2 75,2';

/* ───────── header ───────── */
const header = $('.site-header');
const onScroll = () => header.classList.toggle('is-stuck', scrollY > 24);
onScroll();
addEventListener('scroll', onScroll, { passive: true });

/* ───────── catálogo: estado dinámico ───────── */
const grid = $('#grid');
const input = $<HTMLInputElement>('#q');
const empty = $('#empty');
const countNum = $('#countNum');
let items = $$('#grid .item');
let query = '';
let shown = items.length;
let ticket = 0;

function getCategoryBySlug(slug: string): CategoryRecord | undefined {
  return allCategories.find((c) => c.slug === slug);
}

function getTagBySlug(slug: string): TagRecord | undefined {
  return allTags.find((tag) => tag.slug === slug);
}

function getSpecSummary(p: CatalogProduct, lang: 'es' | 'en'): string[] {
  const fromStd = Object.values(p.specValues ?? {}).filter(Boolean);
  const fromLegacy = (p.specs ?? []).map((s) => translateProductText(s, lang));
  return Array.from(new Set([...fromStd, ...fromLegacy]));
}

function renderTagPills(p: CatalogProduct, lang: 'es' | 'en'): string {
  const slugs = new Set(p.tags ?? []);
  if (p.isNew && !slugs.has('nuevo')) slugs.add('nuevo');
  const html: string[] = [];
  for (const slug of slugs) {
    const tag = getTagBySlug(slug);
    if (!tag || !tag.active) continue;
    const label = lang === 'en' ? tag.nameEn || tag.name : tag.name;
    html.push(
      `<span class="card-tag-pill" style="background:${esc(sanitizeHexColor(tag.bgColor))};color:${esc(sanitizeHexColor(tag.textColor, '#ffffff'))}">${esc(label)}</span>`,
    );
  }
  if (!html.length) return '';
  return `<div class="card-tags">${html.join('')}</div>`;
}

function bindTilt(tiles: HTMLElement[]) {
  if (!finePointer || reduced) return;
  tiles.forEach((tile) => {
    if (tile.dataset.tiltBound === '1') return;
    tile.dataset.tiltBound = '1';
    const photo = tile.querySelector<HTMLElement>('.photo');
    if (!photo) return;
    tile.addEventListener('pointermove', (e) => {
      const r = tile.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      photo.style.transform = `rotateY(${x * 14}deg) rotateX(${-y * 14}deg) translate3d(${x * 10}px, ${y * 8}px, 30px) scale(1.12)`;
    });
    tile.addEventListener('pointerleave', () => (photo.style.transform = ''));
  });
}

function buildItemHtml(p: CatalogProduct): string {
  const lang = getLang();
  const catObj = getCategoryBySlug(p.cat);
  const catLabel = catObj
    ? lang === 'en'
      ? catObj.labelEn || catObj.label
      : catObj.label
    : CAT_LABEL[p.cat] || p.cat;
  const locName = translateProductText(p.name, lang);
  const specSummary = getSpecSummary(p, lang);
  const hay = [
    p.code,
    p.name,
    locName,
    ...(p.specs ?? []),
    ...Object.values(p.specValues ?? {}),
    ...(p.tags ?? []),
    catLabel,
  ].join(' ');
  const thumb =
    p.thumbUrl || p.thumbPath || p.imageUrl || p.imagePath || withBase(`/img/${p.code}-s.webp`);
  const full = p.imageUrl || p.imagePath || withBase(`/img/${p.code}.webp`);
  const showPrice = p.showPricePublic && p.priceUsd != null;
  const quoteWord =
    lang === 'en'
      ? siteSettings.storeConfig.quoteTextEn || 'Quote'
      : siteSettings.storeConfig.quoteTextEs || 'Cotizar';
  const quoteLabel = `${quoteWord} ${p.code}`;

  const cartMap = new Map(getCart().map((it) => [it.code.toUpperCase(), it.qty]));
  const inCartQty = cartMap.get(p.code.toUpperCase()) ?? 0;
  const addLabel =
    inCartQty > 0
      ? t('cart.addedBtn', { n: inCartQty }, lang)
      : t('cart.addBtn', undefined, lang);

  const blocks: Record<string, string> = {
    tags: renderTagPills(p, lang),
    code: `<h3 class="code">${esc(p.code)}</h3>`,
    name: `<p class="name">${esc(locName)}</p>`,
    specs: specSummary.length > 0 ? `<p class="specs">${esc(specSummary.join(' · '))}</p>` : '',
    price: showPrice ? `<p class="public-price">${esc(formatUsd(p.priceUsd))}</p>` : '',
    quote: `
      <div class="card-actions">
        <button
          type="button"
          class="add-cart-btn${inCartQty > 0 ? ' is-in-cart' : ''}"
          data-add-cart="${esc(p.code)}"
        >
          <span class="add-cart-plus" aria-hidden="true">${inCartQty > 0 ? '✓' : '+'}</span>
          <span class="add-cart-label">${esc(addLabel)}</span>
        </button>
        <a
          class="quote-direct"
          href="${esc(wa(t('wa.quoteModel', { code: p.code, name: locName }, lang)))}"
          target="_blank"
          rel="noopener"
          aria-label="${esc(t('cart.directWaAria', { code: p.code }, lang))}"
          title="${esc(quoteLabel)}"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/></svg>
        </a>
      </div>
    `,
  };

  const metaHtml = siteSettings.cardLayout
    .filter((b) => b.visible)
    .map((b) => blocks[b.id] ?? '')
    .join('');

  return `
    <li
      class="item${p.inStock ? '' : ' is-out'}"
      data-code="${esc(p.code)}"
      data-cat="${esc(p.cat)}"
      data-hay="${esc(hay)}"
      data-name="${esc(p.name)}"
      data-specs="${esc(JSON.stringify(p.specs ?? []))}"
      data-specvalues="${esc(JSON.stringify(p.specValues ?? {}))}"
      data-tags="${esc(JSON.stringify(p.tags ?? []))}"
      data-pcs="${p.pcs ?? ''}"
      data-catlabel="${esc(catLabel)}"
      data-img="${esc(full)}"
      data-price="${showPrice ? esc(formatUsd(p.priceUsd)) : ''}"
      data-new="${p.isNew ? '1' : '0'}"
      data-stock="${p.inStock ? '1' : '0'}"
      data-w="${p.w ?? 1000}"
      data-h="${p.h ?? 1000}"
    >
      <button class="tile" type="button" aria-label="${esc(t('cat.viewDetail', { code: p.code }, lang))}">
        <span class="hexbg" aria-hidden="true">
          <svg viewBox="-4 -4 108 98"><polygon points="${HEX}" fill="#fdeced" stroke="#fdeced" stroke-width="6" stroke-linejoin="round" /></svg>
        </span>
        <span class="photo">
          <img src="${esc(thumb)}" alt="${esc(locName)} ${esc(p.code)}" loading="lazy" decoding="async" width="460" height="460" />
        </span>
        ${p.isNew ? `<span class="badge-new">${esc(t('cat.badgeNew', undefined, lang))}</span>` : ''}
        ${!p.inStock ? `<span class="badge-out">${esc(t('cat.badgeOut', undefined, lang))}</span>` : ''}
        ${siteSettings.storeConfig.showPcs && p.pcs ? `<span class="pcs">${p.pcs} PCS</span>` : ''}
        <span class="open-hint" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17 17 7M7 7h10v10"/></svg>
        </span>
      </button>
      <div class="meta">
        ${metaHtml}
      </div>
    </li>
  `;
}

function applyStoreConfigClasses() {
  grid.classList.toggle('grid-cols-4', siteSettings.storeConfig.gridCols === 4);
  grid.classList.toggle('img-fit-contain', siteSettings.storeConfig.imageFit === 'contain');
}

function syncCategoryHeaderAndChips() {
  const lang = getLang();
  const catObj = getCategoryBySlug(activeCatSlug);
  const label = catObj
    ? lang === 'en'
      ? catObj.labelEn || catObj.label
      : catObj.label
    : CAT_LABEL[activeCatSlug] || activeCatSlug;
  const blurb = catObj ? (lang === 'en' ? catObj.blurbEn || catObj.blurb : catObj.blurb) : '';

  document.title = t('cat.title', { label }, lang);
  const titleEl = document.getElementById('catTitle');
  if (titleEl) titleEl.textContent = label;
  const crumbEl = document.getElementById('catCrumb');
  if (crumbEl) crumbEl.textContent = label;
  const blurbEl = document.getElementById('catBlurb');
  if (blurbEl && blurb) blurbEl.textContent = blurb;

  const chipsNav = document.querySelector<HTMLElement>('.chips');
  if (chipsNav && allCategories.length > 0) {
    chipsNav.innerHTML = allCategories
      .map((c) => {
        const cLabel = lang === 'en' ? c.labelEn || c.label : c.label;
        const isCurrent = c.slug === activeCatSlug;
        return `<a class="chip" href="${esc(categoryHref(c.slug))}"${isCurrent ? ' aria-current="page"' : ''}>${esc(cLabel)}</a>`;
      })
      .join('');
  }
}

function matches(it: HTMLElement) {
  return !query || norm(it.dataset.hay || '').includes(query);
}

async function apply(skipOutAnim = false) {
  const my = ++ticket;
  const next = items.filter(matches);
  const prev = items.filter((i) => !i.hidden);
  if (!reduced && !skipOutAnim && prev.length) {
    try {
      await animate(prev.slice(0, 24), { opacity: 0, y: 10 }, { duration: 0.14, ease: 'easeIn' });
    } catch {}
  }
  if (my !== ticket) return;
  items.forEach((i) => {
    i.hidden = !next.includes(i);
    i.style.opacity = '';
    i.style.transform = '';
  });
  const vis = next.slice(0, 24);
  if (!reduced && !skipOutAnim) {
    animate(vis, { opacity: [0, 1], y: [18, 0] }, { duration: 0.55, ease: EASE, delay: stagger(0.02) });
  }
  if (reduced) countNum.textContent = String(next.length);
  else
    animate(shown, next.length, {
      duration: 0.45,
      ease: EASE,
      onUpdate: (v) => (countNum.textContent = String(Math.round(v))),
    });
  shown = next.length;
  empty.classList.toggle('show', next.length === 0);
  if (next.length === 0) {
    const rawQ = input.value.trim();
    $('#emptyQ').textContent = rawQ;
    ($('#emptyWa') as HTMLAnchorElement).href = wa(t('wa.askMissing', { q: rawQ }));
    const msgEl = $('#emptyNotifyMsg');
    if (msgEl) msgEl.hidden = true;
  }
}

let qTimer: number | undefined;
input.addEventListener('input', () => {
  clearTimeout(qTimer);
  qTimer = window.setTimeout(() => {
    query = norm(input.value.trim());
    apply();
  }, 140);
});
$('#clear').addEventListener('click', () => {
  input.value = '';
  query = '';
  apply();
  input.focus();
});
addEventListener('keydown', (e) => {
  const tEl = e.target as HTMLElement;
  if (e.key === '/' && !/input|textarea/i.test(tEl.tagName)) {
    e.preventDefault();
    input.focus();
    input.select();
  }
  if (e.key === 'Escape' && document.activeElement === input && input.value) {
    input.value = '';
    query = '';
    apply();
  }
});

/* ───────── aviso en búsqueda sin resultado ───────── */
const emptyNotifyForm = document.querySelector<HTMLFormElement>('#emptyNotifyForm');
const emptyNotifyWa = document.querySelector<HTMLInputElement>('#emptyNotifyWa');
const emptyNotifyBtn = document.querySelector<HTMLButtonElement>('#emptyNotifyBtn');
const emptyNotifyMsg = document.querySelector<HTMLElement>('#emptyNotifyMsg');

emptyNotifyForm?.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!emptyNotifyWa || !emptyNotifyMsg) return;
  const whatsapp = emptyNotifyWa.value.trim();
  const term = input.value.trim();
  emptyNotifyMsg.hidden = true;
  emptyNotifyMsg.classList.remove('is-ok', 'is-err');

  if (emptyNotifyBtn) emptyNotifyBtn.disabled = true;
  try {
    await submitLead({
      name: `Cliente buscando "${term || 'modelo'}"`,
      whatsapp,
      interests: [activeCatSlug],
      source: 'busqueda_sin_resultado',
      productCode: term || undefined,
    });
    emptyNotifyMsg.textContent = t('cat.notifyOk');
    emptyNotifyMsg.classList.add('is-ok');
    emptyNotifyMsg.hidden = false;
    emptyNotifyForm.reset();
  } catch (err) {
    emptyNotifyMsg.textContent = err instanceof Error ? err.message : t('cat.notifyErr');
    emptyNotifyMsg.classList.add('is-err');
    emptyNotifyMsg.hidden = false;
  } finally {
    if (emptyNotifyBtn) emptyNotifyBtn.disabled = false;
  }
});

/* ───────── aparición lenta y escalonada al hacer scroll ───────── */
let itemRevealObserver: IntersectionObserver | null = null;
let catalogInitialRevealDone = false;

function observeCatalogItems(forceReset = false) {
  if (itemRevealObserver) {
    itemRevealObserver.disconnect();
    itemRevealObserver = null;
  }

  if (reduced || query || (catalogInitialRevealDone && !forceReset)) {
    items.forEach((i) => {
      i.style.opacity = '';
      i.style.transform = '';
    });
    return;
  }

  const vh = innerHeight;
  const targets = items.filter((i) => !i.hidden);
  const above = targets.filter((i) => i.getBoundingClientRect().top <= vh * 0.92);
  const below = targets.filter((i) => i.getBoundingClientRect().top > vh * 0.92);

  above.forEach((el, idx) => {
    const anim = animate(
      el,
      { opacity: [0, 1], y: [28, 0], scale: [0.97, 1] },
      { duration: 1.0, ease: EASE, delay: Math.min(idx * 0.06, 0.36) },
    );
    anim.finished
      .then(() => {
        el.style.opacity = '';
        el.style.transform = '';
      })
      .catch(() => {
        el.style.opacity = '';
        el.style.transform = '';
      });
  });

  if (below.length === 0) {
    catalogInitialRevealDone = true;
    return;
  }

  below.forEach((el) => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(38px) scale(0.97)';
  });

  itemRevealObserver = new IntersectionObserver(
    (entries) => {
      const incoming = entries
        .filter((e) => e.isIntersecting)
        .map((e) => e.target as HTMLElement);
      if (!incoming.length) return;
      incoming.forEach((el, idx) => {
        itemRevealObserver?.unobserve(el);
        const anim = animate(
          el,
          { opacity: [0, 1], y: [38, 0], scale: [0.97, 1] },
          { duration: 1.05, ease: EASE, delay: Math.min(idx * 0.075, 0.45) },
        );
        anim.finished
          .then(() => {
            el.style.opacity = '';
            el.style.transform = '';
          })
          .catch(() => {
            el.style.opacity = '';
            el.style.transform = '';
          });
      });
    },
    { threshold: 0.08, rootMargin: '0px 0px -5% 0px' },
  );

  below.forEach((el) => itemRevealObserver?.observe(el));
  catalogInitialRevealDone = true;
}

if (!reduced) {
  const cl = $$('.vip-strip-inner, .closing-card, .catalog-head > *');
  cl.forEach((e) => {
    e.style.opacity = '0';
    e.style.transform = 'translateY(30px)';
  });
  inView(
    cl,
    (el) => {
      const anim = animate(
        el,
        { opacity: [0, 1], y: [30, 0] },
        { duration: 1.05, ease: EASE, delay: 0.06 },
      );
      anim.finished
        .then(() => {
          (el as HTMLElement).style.opacity = '';
          (el as HTMLElement).style.transform = '';
        })
        .catch(() => {});
    },
    { margin: '0px 0px -8% 0px' },
  );
}

observeCatalogItems(true);
bindTilt($$('.tile'));

function syncCardCartButtons() {
  const lang = getLang();
  const cartMap = new Map(getCart().map((it) => [it.code.toUpperCase(), it.qty]));
  grid.querySelectorAll<HTMLButtonElement>('.add-cart-btn[data-add-cart]').forEach((btn) => {
    const code = (btn.dataset.addCart || '').toUpperCase();
    const qty = cartMap.get(code) ?? 0;
    btn.classList.toggle('is-in-cart', qty > 0);
    const plusEl = btn.querySelector<HTMLElement>('.add-cart-plus');
    const labelEl = btn.querySelector<HTMLElement>('.add-cart-label');
    if (plusEl) plusEl.textContent = qty > 0 ? '✓' : '+';
    if (labelEl) {
      labelEl.textContent =
        qty > 0
          ? t('cart.addedBtn', { n: qty }, lang)
          : t('cart.addBtn', undefined, lang);
    }
  });
}

function renderGridFromCurrent() {
  applyStoreConfigClasses();
  grid.innerHTML = currentProducts.map(buildItemHtml).join('');
  items = $$('#grid .item');
  bindTilt($$('.tile', grid));
  apply(true);
  syncCardCartButtons();
  if (!query) {
    observeCatalogItems(false);
  }
}

syncCardCartButtons();
window.addEventListener('redd:cartchange', syncCardCartButtons);

/* ───────── hidratación completa CMS (Supabase / Modo Local) ───────── */
(async () => {
  try {
    const [cats, tags, settings, all] = await Promise.all([
      loadCategories(),
      loadTags(),
      loadSiteSettings(),
      loadProducts(SEED),
    ]);
    allCategories = cats;
    allTags = tags;
    siteSettings = settings;
    if (settings.whatsappNumber) {
      waNumber = settings.whatsappNumber;
      window.__REDD.WA = settings.whatsappNumber;
    }

    if (!window.__REDD.CAT_ID && !params.get('cat') && allCategories.length > 0) {
      activeCatSlug = allCategories[0].slug;
    }

    syncCategoryHeaderAndChips();
    currentProducts = all.filter((p) => p.cat === activeCatSlug);
    renderGridFromCurrent();
  } catch (err) {
    if (import.meta.env.DEV) {
      console.warn('Usando catálogo estático (no se pudo sincronizar):', err);
    }
  }
})();

/* ───────── panel de detalle + PhotoSwipe lightbox ───────── */
const sheet = $<HTMLDialogElement>('#sheet');
const slot = $('#shSlot');
const shZoom = document.querySelector<HTMLButtonElement>('#shZoom');
let closing = false;
let activeSheetItem: HTMLElement | null = null;
let activePswp: PhotoSwipe | null = null;

interface LightboxSlide extends SlideData {
  caption?: string;
}

function openPhotoLightbox(activeLi: HTMLElement) {
  if (activePswp) return;
  const lang = getLang();
  const visibleItems = items.filter((i) => !i.hidden);
  const pool = visibleItems.length > 0 ? visibleItems : [activeLi];
  const currentImgEl = slot.querySelector('img');
  const activeCode = activeLi.dataset.code || '';

  const dataSource: LightboxSlide[] = pool.map((li) => {
    const code = li.dataset.code || '';
    const locName = translateProductText(li.dataset.name || '', lang);
    const src = li.dataset.img || withBase(`/img/${code}.webp`);
    const isActive = code === activeCode;
    const natW = isActive && currentImgEl?.naturalWidth ? currentImgEl.naturalWidth : 0;
    const natH = isActive && currentImgEl?.naturalHeight ? currentImgEl.naturalHeight : 0;
    return {
      src,
      width: natW || Number(li.dataset.w) || 1000,
      height: natH || Number(li.dataset.h) || 1000,
      alt: `${locName} ${code}`,
      caption: locName ? `${code} · ${locName}` : code,
    };
  });

  const startIndex = Math.max(
    0,
    pool.findIndex((li) => (li.dataset.code || '') === activeCode),
  );

  sheet.style.transform = '';

  const pswp = new PhotoSwipe({
    dataSource,
    index: startIndex,
    appendToEl: sheet,
    bgOpacity: 0.94,
    showHideAnimationType: 'zoom',
    padding: { top: 56, bottom: 76, left: 16, right: 16 },
    initialZoomLevel: 'fit',
    secondaryZoomLevel: 2,
    maxZoomLevel: 3.5,
    wheelToZoom: true,
    closeTitle: t('sheet.close', undefined, lang),
  });

  pswp.on('uiRegister', () => {
    pswp.ui?.registerElement({
      name: 'redd-caption',
      order: 9,
      isButton: false,
      appendTo: 'root',
      html: '',
      onInit: (el, instance) => {
        el.className = 'pswp__redd-caption';
        const update = () => {
          const data = instance.currSlide?.data as LightboxSlide | undefined;
          el.textContent = data?.caption ?? '';
        };
        instance.on('change', update);
        update();
      },
    });
  });

  pswp.on('destroy', () => {
    activePswp = null;
  });

  activePswp = pswp;
  pswp.init();
}

function renderSheetContent(li: HTMLElement) {
  const lang = getLang();
  const code = li.dataset.code!;
  const rawName = li.dataset.name!;
  const rawSpecs: string[] = JSON.parse(li.dataset.specs || '[]');
  const specValues: Record<string, string> = JSON.parse(li.dataset.specvalues || '{}');
  const locName = translateProductText(rawName, lang);
  const catObj = getCategoryBySlug(li.dataset.cat || activeCatSlug);
  const catLabel = catObj
    ? lang === 'en'
      ? catObj.labelEn || catObj.label
      : catObj.label
    : CAT_LABEL[li.dataset.cat || activeCatSlug] || activeCatSlug;
  const pcs = li.dataset.pcs;
  const price = li.dataset.price;
  const inStock = li.dataset.stock !== '0';

  $('#shCode').textContent = code;
  $('#shName').textContent = locName;
  $('#shCat').textContent = catLabel;

  const rows: [string, string][] = [
    [t('sheet.model', undefined, lang), code],
    [t('sheet.type', undefined, lang), catLabel],
  ];

  // Campos estándar de la categoría primero (con etiquetas claras)
  if (catObj?.specFields?.length) {
    for (const def of catObj.specFields) {
      const val = specValues[def.key];
      if (val) {
        rows.push([lang === 'en' ? def.labelEn || def.label : def.label, val]);
      }
    }
  } else {
    for (const [k, v] of Object.entries(specValues)) {
      rows.push([k, v]);
    }
  }

  rawSpecs.forEach((s) => rows.push([t('sheet.feature', undefined, lang), translateProductText(s, lang)]));
  if (pcs) rows.push([t('sheet.qty', undefined, lang), `${pcs} PCS`]);
  if (price) rows.push([t('sheet.price', undefined, lang), price]);
  if (!inStock) rows.push([t('sheet.availability', undefined, lang), t('sheet.outOfStock', undefined, lang)]);

  $('#shSpecs').innerHTML = rows
    .map(([k, v]) => `<li><span>${esc(k)}</span><span>${esc(v)}</span></li>`)
    .join('');

  ($('#shWa') as HTMLAnchorElement).href = wa(
    t('wa.quoteModel', { code, name: locName }, lang),
  );
}

function openSheet(li: HTMLElement) {
  activeSheetItem = li;
  sheetQty = 1;
  syncSheetQty();
  const lang = getLang();
  const code = li.dataset.code!;
  const locName = translateProductText(li.dataset.name!, lang);
  const imgSrc = li.dataset.img || withBase(`/img/${code}.webp`);
  renderSheetContent(li);
  const img = document.createElement('img');
  img.src = imgSrc;
  img.alt = `${locName} ${code}`;
  img.width = 800;
  img.height = 800;
  slot.replaceChildren(img);
  sheet.showModal();
  sheet.scrollTop = 0;
  $('.sheet-inner', sheet).scrollTop = 0;
  if (!reduced) {
    const mobile = matchMedia('(max-width: 640px)').matches;
    const anim = animate(sheet, mobile ? { y: ['100%', '0%'] } : { x: ['100%', '0%'] }, {
      duration: 0.55,
      ease: EASE,
    });
    anim.finished
      .then(() => {
        if (sheet.open && !closing) sheet.style.transform = '';
      })
      .catch(() => {});
    animate(
      img,
      { opacity: [0, 1], scale: [0.88, 1], y: [24, 0] },
      { duration: 0.8, ease: EASE, delay: 0.15 },
    );
    animate(
      '.sheet-body > *',
      { opacity: [0, 1], y: [16, 0] },
      { duration: 0.6, ease: EASE, delay: stagger(0.05, { startDelay: 0.25 }) },
    );
  }
}

async function closeSheet() {
  if (closing || !sheet.open) return;
  closing = true;
  if (activePswp) {
    activePswp.close();
  }
  if (!reduced) {
    const mobile = matchMedia('(max-width: 640px)').matches;
    try {
      await animate(sheet, mobile ? { y: '100%' } : { x: '100%' }, {
        duration: 0.32,
        ease: [0.5, 0, 0.75, 0],
      });
    } catch {}
  }
  sheet.close();
  sheet.style.transform = '';
  closing = false;
}

const shQtyMinus = document.querySelector<HTMLButtonElement>('#shQtyMinus');
const shQtyPlus = document.querySelector<HTMLButtonElement>('#shQtyPlus');
const shQtyVal = document.querySelector<HTMLElement>('#shQtyVal');
const shAddCart = document.querySelector<HTMLButtonElement>('#shAddCart');
const shAddCartLabel = document.querySelector<HTMLElement>('#shAddCartLabel');
let sheetQty = 1;
let shAddTimer: number | undefined;

function syncSheetQty() {
  if (shQtyVal) shQtyVal.textContent = String(sheetQty);
}

shQtyMinus?.addEventListener('click', () => {
  sheetQty = Math.max(1, sheetQty - 1);
  syncSheetQty();
});
shQtyPlus?.addEventListener('click', () => {
  sheetQty = Math.min(999, sheetQty + 1);
  syncSheetQty();
});

function getItemCartPayload(li: HTMLElement) {
  const code = li.dataset.code || '';
  const name = li.dataset.name || '';
  const pcsRaw = Number(li.dataset.pcs || 0);
  const imgEl = li.querySelector<HTMLImageElement>('img');
  const thumb = imgEl?.getAttribute('src') || li.dataset.img || withBase(`/img/${code}-s.webp`);
  return {
    code,
    name,
    pcs: Number.isFinite(pcsRaw) && pcsRaw > 0 ? Math.round(pcsRaw) : null,
    thumb,
  };
}

shAddCart?.addEventListener('click', () => {
  if (!activeSheetItem) return;
  const payload = getItemCartPayload(activeSheetItem);
  addToCart(payload, sheetQty);
  showCartToast(payload.code);
  if (shAddCartLabel) {
    shAddCartLabel.textContent = t('cart.addedSheet');
    shAddCart.classList.add('is-added');
    clearTimeout(shAddTimer);
    shAddTimer = window.setTimeout(() => {
      shAddCartLabel.textContent = t('cart.addSheet');
      shAddCart.classList.remove('is-added');
    }, 1500);
  }
});

grid.addEventListener('click', (e) => {
  const target = e.target as HTMLElement;
  const addBtn = target.closest<HTMLButtonElement>('.add-cart-btn[data-add-cart]');
  if (addBtn) {
    e.stopPropagation();
    const li = addBtn.closest<HTMLElement>('.item');
    if (li) {
      const payload = getItemCartPayload(li);
      addToCart(payload, 1);
      showCartToast(payload.code);
    }
    return;
  }
  const tile = target.closest('.tile');
  if (tile) openSheet(tile.closest('.item') as HTMLElement);
});
shZoom?.addEventListener('click', () => {
  if (activeSheetItem) openPhotoLightbox(activeSheetItem);
});
$('#shClose').addEventListener('click', closeSheet);
sheet.addEventListener('cancel', (e) => {
  e.preventDefault();
  if (activePswp) {
    activePswp.close();
    return;
  }
  closeSheet();
});
sheet.addEventListener('click', (e) => {
  if (activePswp) return;
  if (e.target === sheet) closeSheet();
});

/* ───────── sincronización de idioma en catálogo ───────── */
function syncCatalogLang() {
  syncCategoryHeaderAndChips();
  if (currentProducts.length > 0) {
    renderGridFromCurrent();
  } else {
    syncCardCartButtons();
  }
  if (sheet.open && activeSheetItem) {
    renderSheetContent(activeSheetItem);
  }
  const rawQ = input.value.trim();
  if (empty.classList.contains('show') && rawQ) {
    ($('#emptyWa') as HTMLAnchorElement).href = wa(t('wa.askMissing', { q: rawQ }));
  }
}
syncCatalogLang();
window.addEventListener('redd:langchange', syncCatalogLang);

/* ───────── modal Lista VIP ───────── */
initEarlyAccessForms();
const vipDialog = document.querySelector<HTMLDialogElement>('#vipDialog');
const openVipBtn = document.querySelector<HTMLButtonElement>('#openVipModal');
const closeVipBtn = document.querySelector<HTMLButtonElement>('#vipClose');

openVipBtn?.addEventListener('click', () => {
  if (!vipDialog) return;
  vipDialog.showModal();
  if (!reduced) {
    animate(vipDialog, { opacity: [0, 1], y: [18, 0] }, { duration: 0.35, ease: EASE });
  }
});
closeVipBtn?.addEventListener('click', () => vipDialog?.close());
vipDialog?.addEventListener('click', (e) => {
  if (e.target === vipDialog) vipDialog.close();
});
