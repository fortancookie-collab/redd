import { animate, inView, stagger } from 'motion';
import PhotoSwipe, { type SlideData } from 'photoswipe';
import 'photoswipe/style.css';
import { CAT_LABEL } from '../lib/format';
import { getLang, t, translateProductText, type I18nKey } from '../lib/i18n';
import { formatUsd, loadProducts, submitLead, type CatalogProduct } from '../lib/store';
import { withBase } from '../lib/url';
import { initEarlyAccessForms } from './early-access';

const WA = window.__REDD.WA;
const CAT_ID = window.__REDD.CAT_ID ?? '';
const SEED = window.__REDD.SEED ?? [];
const $ = <T extends HTMLElement>(s: string, r: ParentNode = document) => r.querySelector(s) as T;
const $$ = <T extends HTMLElement>(s: string, r: ParentNode = document) =>
  Array.from(r.querySelectorAll(s)) as T[];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
const EASE = [0.16, 1, 0.3, 1] as const;
const wa = (msg: string) => `https://wa.me/${WA}?text=${encodeURIComponent(msg)}`;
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
  const catLabel = CAT_LABEL[p.cat] || 'Catálogo';
  const locName = translateProductText(p.name, lang);
  const locSpecs = p.specs.map((s) => translateProductText(s, lang));
  const hay = [p.code, p.name, locName, ...p.specs, ...locSpecs, catLabel].join(' ');
  const thumb = p.thumbUrl || p.thumbPath || p.imageUrl || p.imagePath || withBase(`/img/${p.code}-s.webp`);
  const full = p.imageUrl || p.imagePath || withBase(`/img/${p.code}.webp`);
  const showPrice = p.showPricePublic && p.priceUsd != null;
  const quoteLabel = `${t('wa.quoteBtn', undefined, lang)} ${p.code}`;
  return `
    <li
      class="item${p.inStock ? '' : ' is-out'}"
      data-code="${esc(p.code)}"
      data-cat="${esc(p.cat)}"
      data-hay="${esc(hay)}"
      data-name="${esc(p.name)}"
      data-specs="${esc(JSON.stringify(p.specs))}"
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
        ${p.pcs ? `<span class="pcs">${p.pcs} PCS</span>` : ''}
        <span class="open-hint" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17 17 7M7 7h10v10"/></svg>
        </span>
      </button>
      <div class="meta">
        <h3 class="code">${esc(p.code)}</h3>
        <p class="name">${esc(locName)}</p>
        ${locSpecs.length > 0 ? `<p class="specs">${esc(locSpecs.join(' · '))}</p>` : ''}
        ${showPrice ? `<p class="public-price">${esc(formatUsd(p.priceUsd))}</p>` : ''}
        <a
          class="quote"
          href="${esc(wa(t('wa.quoteModel', { code: p.code, name: locName }, lang)))}"
          target="_blank"
          rel="noopener"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/></svg>
          <span class="quote-label">${esc(quoteLabel)}</span>
        </a>
      </div>
    </li>
  `;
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
  const t = e.target as HTMLElement;
  if (e.key === '/' && !/input|textarea/i.test(t.tagName)) {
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
      interests: [CAT_LABEL[CAT_ID] || 'Todo'],
      source: 'busqueda_sin_resultado',
      productCode: term || undefined,
    });
    emptyNotifyMsg.textContent = t('cat.notifyOk');
    emptyNotifyMsg.classList.add('is-ok');
    emptyNotifyMsg.hidden = false;
    emptyNotifyForm.reset();
  } catch (err) {
    emptyNotifyMsg.textContent =
      err instanceof Error ? err.message : t('cat.notifyErr');
    emptyNotifyMsg.classList.add('is-err');
    emptyNotifyMsg.hidden = false;
  } finally {
    if (emptyNotifyBtn) emptyNotifyBtn.disabled = false;
  }
});

/* ───────── aparición al hacer scroll ───────── */
if (!reduced) {
  const vh = innerHeight;
  const below = items.filter((i) => i.getBoundingClientRect().top > vh * 0.95);
  below.forEach((i) => {
    i.style.opacity = '0';
    i.style.transform = 'translateY(26px)';
  });
  inView(
    below,
    (el) => {
      animate(el, { opacity: 1, y: 0 }, { duration: 0.8, ease: EASE });
    },
    { margin: '0px 0px -8% 0px' },
  );
  const cl = $$('.vip-strip-inner, .closing h2, .closing p, .closing .btn, .catalog-head > *');
  cl.forEach((e) => {
    e.style.opacity = '0';
    e.style.transform = 'translateY(24px)';
  });
  inView(
    cl,
    (el) => {
      animate(el, { opacity: 1, y: 0 }, { duration: 0.9, ease: EASE, delay: 0.05 });
    },
    { margin: '0px 0px -10% 0px' },
  );
}

bindTilt($$('.tile'));

/* ───────── hidratación desde Supabase / Modo Local ───────── */
(async () => {
  try {
    const all = await loadProducts(SEED);
    const catProducts = all.filter((p) => p.cat === CAT_ID);
    const currentCodes = items.map((el) => el.dataset.code).join('|');
    const nextSig = catProducts
      .map(
        (p) =>
          `${p.code}:${p.name}:${p.pcs ?? ''}:${p.isNew ? 1 : 0}:${p.inStock ? 1 : 0}:${p.showPricePublic ? p.priceUsd ?? '' : ''}:${p.imageUrl ?? p.imagePath}`,
      )
      .join('|');
    const hasCustomChange =
      catProducts.map((p) => p.code).join('|') !== currentCodes ||
      catProducts.some(
        (p) =>
          p.isNew ||
          !p.inStock ||
          (p.showPricePublic && p.priceUsd != null) ||
          (p.imageUrl && p.imageUrl !== withBase(`/img/${p.code}.webp`)),
      );
    if (hasCustomChange && nextSig) {
      grid.innerHTML = catProducts.map(buildItemHtml).join('');
      items = $$('#grid .item');
      bindTilt($$('.tile', grid));
      apply(true);
    }
  } catch (err) {
    console.warn('Usando catálogo estático (no se pudo sincronizar):', err);
  }
})();

/* ───────── panel de detalle ───────── */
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

  // Limpiar cualquier transform residual para que position:fixed cubra toda la pantalla.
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
  const locName = translateProductText(rawName, lang);
  const locSpecs = rawSpecs.map((s) => translateProductText(s, lang));
  const catKey = `cat.${li.dataset.cat || CAT_ID}.label` as I18nKey;
  const catLabel = t(catKey, undefined, lang);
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
  locSpecs.forEach((s) => rows.push([t('sheet.feature', undefined, lang), s]));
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

grid.addEventListener('click', (e) => {
  const tile = (e.target as HTMLElement).closest('.tile');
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
  const lang = getLang();
  const catLabel = t(`cat.${CAT_ID}.label` as I18nKey, undefined, lang);
  document.title = t('cat.title', { label: catLabel }, lang);
  items.forEach((li) => {
    const code = li.dataset.code || '';
    const rawName = li.dataset.name || '';
    const rawSpecs: string[] = JSON.parse(li.dataset.specs || '[]');
    const locName = translateProductText(rawName, lang);
    const locSpecs = rawSpecs.map((s) => translateProductText(s, lang));
    const nmEl = li.querySelector('.meta .name');
    if (nmEl) nmEl.textContent = locName;
    const spEl = li.querySelector('.meta .specs');
    if (spEl) spEl.textContent = locSpecs.join(' · ');
    const badgeNew = li.querySelector('.badge-new');
    if (badgeNew) badgeNew.textContent = t('cat.badgeNew', undefined, lang);
    const badgeOut = li.querySelector('.badge-out');
    if (badgeOut) badgeOut.textContent = t('cat.badgeOut', undefined, lang);
    const tile = li.querySelector('.tile');
    if (tile) tile.setAttribute('aria-label', t('cat.viewDetail', { code }, lang));
    const qLink = li.querySelector<HTMLAnchorElement>('a.quote');
    if (qLink) {
      qLink.href = wa(t('wa.quoteModel', { code, name: locName }, lang));
      const labelEl = qLink.querySelector('.quote-label') || qLink.querySelector('span');
      if (labelEl) labelEl.textContent = `${t('wa.quoteBtn', undefined, lang)} ${code}`;
    }
  });
  if (sheet.open && activeSheetItem) {
    renderSheetContent(activeSheetItem);
  }
  const rawQ = input.value.trim();
  if (empty.classList.contains('show') && rawQ) {
    ($('#emptyWa') as HTMLAnchorElement).href = wa(t('wa.askMissing', { q: rawQ }, lang));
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
