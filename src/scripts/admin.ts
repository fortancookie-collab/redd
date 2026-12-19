import migration0002Sql from '../../supabase/migrations/20260418000002_cms_categories_tags_layout.sql?raw';
import {
  CARD_BLOCK_LABEL,
  DEFAULT_SITE_SETTINGS,
  HOME_SECTION_LABEL,
  slugify,
  type CardBlockId,
  type CategoryRecord,
  type HomeSectionId,
  type SiteSettingsRecord,
  type SpecFieldDef,
  type TagRecord,
} from '../lib/cms-defaults';
import {
  adminSignIn,
  adminSignOut,
  getAdminUser,
  isSupabaseConfigured,
  onAdminAuthChange,
} from '../lib/supabase-client';
import {
  SOURCE_LABEL,
  buildLeadsCsv,
  buildProductsCsv,
  bulkUpdateProducts,
  deleteLead,
  digitsOnly,
  formatUsd,
  importSeedProductsToSupabase,
  isCmsSchemaMissing,
  loadCategories,
  loadLeads,
  loadProducts,
  loadSiteSettings,
  loadTags,
  removeCategory,
  removeProduct,
  removeTag,
  resetDemoStore,
  sanitizeHexColor,
  saveSiteSettings,
  updateLeadStatus,
  uploadProductImage,
  upsertCategory,
  upsertProduct,
  upsertTag,
  type CatalogProduct,
  type LeadRecord,
  type LeadStatus,
} from '../lib/store';
import { withBase } from '../lib/url';

declare global {
  interface Window {
    __REDD_ADMIN: {
      SEED: CatalogProduct[];
      WA: string;
    };
  }
}

const { SEED } = window.__REDD_ADMIN;
const live = isSupabaseConfigured();
const allowDemo = import.meta.env.DEV;
const DEMO_SESSION_KEY = 'redd_admin_demo_session';

const $ = <T extends HTMLElement>(s: string) => document.querySelector(s) as T;
const esc = (s: string | null | undefined) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

let products: CatalogProduct[] = [];
let categories: CategoryRecord[] = [];
let tags: TagRecord[] = [];
let leads: LeadRecord[] = [];
let siteSettings: SiteSettingsRecord = { ...DEFAULT_SITE_SETTINGS };

let selectedProdIds = new Set<string>();
let editingProdId: string | null = null;
let editingCatId: string | null = null;
let editingTagId: string | null = null;

let currentProdImgPath = '';
let currentProdThumbPath = '';
let currentProdImgUrl = '';
let pfPreviewMode: 'card' | 'sheet' = 'card';
let studioDevice: 'desktop' | 'mobile' = 'desktop';
let draftSpecFields: SpecFieldDef[] = [];
let draftCardLayout = [...DEFAULT_SITE_SETTINGS.cardLayout];
let draftHomeSections = [...DEFAULT_SITE_SETTINGS.homeSections];
let toastTimer: number | undefined;

function toast(msg: string, isErr = false) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.toggle('is-err', isErr);
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    el.hidden = true;
  }, 3400);
}

function downloadCsv(filename: string, csv: string) {
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function catLabelOf(slug: string): string {
  return categories.find((c) => c.slug === slug)?.label ?? slug;
}

function tagObjOf(slug: string): TagRecord | undefined {
  return tags.find((t) => t.slug === slug);
}

/* ───────── modo / header / SQL banner ───────── */
const modePill = $('#modePill');
if (live) {
  modePill.textContent = 'Supabase conectado';
  modePill.classList.add('is-live');
} else {
  modePill.textContent = 'Modo Local de Prueba';
}

$('#copySqlBtn').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(migration0002Sql);
    toast('SQL copiado. Pégalo en Supabase → SQL Editor → Run.');
  } catch {
    toast('No se pudo copiar automáticamente; abre supabase/migrations/20260418000002_cms_categories_tags_layout.sql', true);
  }
});

/* ───────── auth gate ───────── */
const authGate = $('#authGate');
const demoGate = $('#demoGate');
const loginGate = $('#loginGate');
const dashboard = $('#dashboard');
const logoutBtn = $('#logoutBtn');
const demoBanner = $('#demoBanner');
const sqlBanner = $('#sqlBanner');

function showGate(which: 'demo' | 'login') {
  authGate.hidden = false;
  dashboard.hidden = true;
  logoutBtn.hidden = true;
  demoGate.hidden = which !== 'demo';
  loginGate.hidden = which !== 'login';
}

async function enterDashboard() {
  authGate.hidden = true;
  dashboard.hidden = false;
  logoutBtn.hidden = false;
  demoBanner.hidden = live;
  await refreshAll();
}

function clearAdminMemory() {
  products = [];
  leads = [];
  selectedProdIds.clear();
  prodTableBody.innerHTML = '';
  leadTableBody.innerHTML = '';
}

async function initAuth() {
  if (!live) {
    if (!allowDemo) {
      const enterBtn = document.getElementById('enterDemoBtn') as HTMLButtonElement | null;
      const demoCard = document.getElementById('demoGate');
      if (enterBtn) enterBtn.hidden = true;
      const noteBox = demoCard?.querySelector<HTMLElement>('.adm-note-box');
      if (noteBox) {
        noteBox.textContent =
          'El panel de administración no está disponible temporalmente porque falta la conexión con Supabase.';
      }
      showGate('demo');
      return;
    }
    if (sessionStorage.getItem(DEMO_SESSION_KEY) === '1') {
      await enterDashboard();
    } else {
      showGate('demo');
    }
    return;
  }

  onAdminAuthChange((event, user) => {
    if (event === 'SIGNED_OUT' || !user || !user.isAdmin) {
      clearAdminMemory();
      showGate('login');
    }
  });

  const user = await getAdminUser();
  if (user && user.isAdmin) {
    await enterDashboard();
  } else {
    showGate('login');
  }
}

$('#enterDemoBtn').addEventListener('click', async () => {
  if (!allowDemo) return;
  sessionStorage.setItem(DEMO_SESSION_KEY, '1');
  await enterDashboard();
});

$('#loginForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const errEl = $('#loginError');
  const btn = $<HTMLButtonElement>('#loginSubmit');
  errEl.hidden = true;
  btn.disabled = true;
  const email = $<HTMLInputElement>('#loginEmail').value;
  const pwd = $<HTMLInputElement>('#loginPassword').value;
  const res = await adminSignIn(email, pwd);
  btn.disabled = false;
  if (res.status === 'signed_in') {
    await enterDashboard();
  } else {
    errEl.textContent = res.message;
    errEl.hidden = false;
  }
});

logoutBtn.addEventListener('click', async () => {
  clearAdminMemory();
  if (live) {
    await adminSignOut();
    showGate('login');
  } else {
    sessionStorage.removeItem(DEMO_SESSION_KEY);
    showGate('demo');
  }
});

$('#resetDemoBtn').addEventListener('click', async () => {
  if (!confirm('¿Restaurar los datos de prueba en este navegador?')) return;
  resetDemoStore();
  selectedProdIds.clear();
  await refreshAll();
  toast('Datos de prueba restaurados.');
});

/* ───────── 5 tabs ───────── */
const TAB_MAP = [
  { tab: 'tabProducts', panel: 'panelProducts' },
  { tab: 'tabCategories', panel: 'panelCategories' },
  { tab: 'tabTags', panel: 'panelTags' },
  { tab: 'tabDesign', panel: 'panelDesign' },
  { tab: 'tabLeads', panel: 'panelLeads' },
] as const;

function switchTab(activeTabId: string) {
  for (const t of TAB_MAP) {
    const active = t.tab === activeTabId;
    document.getElementById(t.tab)?.setAttribute('aria-selected', String(active));
    const panel = document.getElementById(t.panel);
    if (panel) panel.hidden = !active;
  }
  if (activeTabId === 'tabDesign') {
    renderStudioControls();
    renderStudioPreview();
  }
}

for (const t of TAB_MAP) {
  document.getElementById(t.tab)?.addEventListener('click', () => switchTab(t.tab));
}

/* ───────── refreshAll & KPIs ───────── */
async function refreshAll() {
  try {
    const [pList, cList, tList, lList, cfg] = await Promise.all([
      loadProducts(SEED, { includeInactive: true }),
      loadCategories({ includeInactive: true }),
      loadTags({ includeInactive: true }),
      loadLeads(),
      loadSiteSettings(),
    ]);
    products = pList;
    categories = cList;
    tags = tList;
    leads = lList;
    siteSettings = cfg;
    draftCardLayout = cfg.cardLayout.map((b) => ({ ...b }));
    draftHomeSections = cfg.homeSections.map((s) => ({ ...s }));

    sqlBanner.hidden = !live || !isCmsSchemaMissing();

    renderKpis();
    syncCategorySelects();
    renderProducts();
    renderBulkBar();
    renderCategories();
    renderTags();
    renderStudioControls();
    renderStudioPreview();
    renderLeads();
  } catch (err) {
    toast(err instanceof Error ? err.message : 'Error al cargar datos.', true);
  }
}

function renderKpis() {
  const activeCount = products.filter((p) => p.active).length;
  const outCount = products.filter((p) => !p.inStock).length;
  const newLeads = leads.filter((l) => l.status === 'nuevo').length;
  $('#kpiProducts').textContent = String(activeCount);
  $('#kpiCatsTags').textContent = `${categories.filter((c) => c.active).length} / ${tags.filter((t) => t.active).length}`;
  $('#kpiOut').textContent = String(outCount);
  $('#kpiLeads').textContent = `${newLeads} / ${leads.length}`;
  $('#tabProdCount').textContent = String(products.length);
  $('#tabCatCount').textContent = String(categories.length);
  $('#tabTagCount').textContent = String(tags.length);
  $('#tabLeadCount').textContent = String(leads.length);
}

function syncCategorySelects() {
  const filterSel = $<HTMLSelectElement>('#prodCatFilter');
  const prevFilter = filterSel.value || 'all';
  filterSel.innerHTML =
    '<option value="all">Todas las categorías</option>' +
    categories.map((c) => `<option value="${esc(c.slug)}">${esc(c.label)}</option>`).join('');
  filterSel.value = categories.some((c) => c.slug === prevFilter) ? prevFilter : 'all';

  const bulkCatSel = $<HTMLSelectElement>('#bulkCatSelect');
  bulkCatSel.innerHTML =
    '<option value="">Cambiar categoría…</option>' +
    categories.map((c) => `<option value="${esc(c.slug)}">${esc(c.label)}</option>`).join('');

  const bulkTagSel = $<HTMLSelectElement>('#bulkTagSelect');
  bulkTagSel.innerHTML =
    '<option value="">Asignar etiqueta…</option>' +
    tags.map((t) => `<option value="${esc(t.slug)}">${esc(t.name)}</option>`).join('');

  const pfCat = $<HTMLSelectElement>('#pfCat');
  const prevPfCat = pfCat.value;
  pfCat.innerHTML = categories
    .map((c) => `<option value="${esc(c.slug)}">${esc(c.label)}</option>`)
    .join('');
  if (prevPfCat && categories.some((c) => c.slug === prevPfCat)) pfCat.value = prevPfCat;

  const sampleSel = $<HTMLSelectElement>('#studioSampleProd');
  const prevSample = sampleSel.value;
  sampleSel.innerHTML = products
    .slice(0, 40)
    .map((p) => `<option value="${esc(p.code)}">${esc(p.code)} · ${esc(p.name)}</option>`)
    .join('');
  if (prevSample && products.some((p) => p.code === prevSample)) sampleSel.value = prevSample;
}

/* ───────── TAB 1: PRODUCTOS ───────── */
const prodSearch = $<HTMLInputElement>('#prodSearch');
const prodCatFilter = $<HTMLSelectElement>('#prodCatFilter');
const prodStockFilter = $<HTMLSelectElement>('#prodStockFilter');
const prodTableBody = $('#prodTableBody');
const prodEmpty = $('#prodEmpty');
const selectAllProds = $<HTMLInputElement>('#selectAllProds');
const bulkBar = $('#bulkBar');

function getFilteredProducts() {
  const q = prodSearch.value.trim().toLowerCase();
  const cat = prodCatFilter.value;
  const st = prodStockFilter.value;
  return products.filter((p) => {
    if (cat !== 'all' && p.cat !== cat) return false;
    if (st === 'instock' && !p.inStock) return false;
    if (st === 'out' && p.inStock) return false;
    if (st === 'hidden' && p.active) return false;
    if (!q) return true;
    return `${p.code} ${p.name} ${(p.specs ?? []).join(' ')} ${(p.tags ?? []).join(' ')} ${Object.values(p.specValues ?? {}).join(' ')}`
      .toLowerCase()
      .includes(q);
  });
}

function renderBulkBar() {
  const count = selectedProdIds.size;
  bulkBar.hidden = count === 0;
  $('#bulkCount').textContent = String(count);
}

function renderProducts() {
  const list = getFilteredProducts();
  prodEmpty.hidden = list.length > 0;
  prodTableBody.innerHTML = list
    .map((p, idx) => {
      const thumb = p.thumbUrl || p.imageUrl || p.imagePath || withBase('/logo.svg');
      const checked = selectedProdIds.has(p.id);
      const tagPills = (p.tags ?? [])
        .map((slug) => {
          const tg = tagObjOf(slug);
          if (!tg) return '';
          return `<span class="tag-pill-preview" style="background:${esc(sanitizeHexColor(tg.bgColor))};color:${esc(sanitizeHexColor(tg.textColor, '#ffffff'))}">${esc(tg.name)}</span>`;
        })
        .join('');
      const stdLine = Object.values(p.specValues ?? {}).filter(Boolean).join(' · ');
      const extraLine = (p.specs ?? []).join(' · ');
      const subText = [stdLine, extraLine].filter(Boolean).join(' · ');
      return `
        <tr>
          <td><input type="checkbox" data-sel="${esc(p.id)}" ${checked ? 'checked' : ''} aria-label="Seleccionar ${esc(p.code)}" /></td>
          <td>
            <div class="order-btns">
              <button class="order-btn" type="button" data-move-prod="${esc(p.id)}" data-dir="-1" ${idx === 0 ? 'disabled' : ''} title="Subir">↑</button>
              <button class="order-btn" type="button" data-move-prod="${esc(p.id)}" data-dir="1" ${idx === list.length - 1 ? 'disabled' : ''} title="Bajar">↓</button>
            </div>
          </td>
          <td><img class="prod-thumb" src="${esc(thumb)}" alt="${esc(p.code)}" loading="lazy" /></td>
          <td><span class="prod-code">${esc(p.code)}</span></td>
          <td>
            <div class="prod-name">${esc(p.name)}</div>
            ${subText ? `<div class="prod-sub">${esc(subText)}</div>` : ''}
            ${tagPills ? `<div class="pill-row" style="margin-top:0.35rem">${tagPills}</div>` : ''}
          </td>
          <td>${esc(catLabelOf(p.cat))}</td>
          <td>${p.pcs != null ? p.pcs : '—'}</td>
          <td>
            <input
              class="inline-price"
              type="number"
              min="0"
              step="0.01"
              placeholder="USD"
              value="${p.priceUsd != null ? p.priceUsd : ''}"
              data-inline-price="${esc(p.id)}"
              aria-label="Precio USD de ${esc(p.code)}"
            />
          </td>
          <td>
            <div class="pill-row">
              <button class="mini-toggle ${p.inStock ? 'is-on' : 'is-out'}" type="button" data-toggle-stock="${esc(p.id)}">${p.inStock ? 'En stock' : 'Agotado'}</button>
              <button class="mini-toggle ${p.active ? 'is-on' : 'is-off'}" type="button" data-toggle-active="${esc(p.id)}">${p.active ? 'Visible' : 'Oculto'}</button>
            </div>
          </td>
          <td>
            <div class="row-actions">
              <button class="adm-btn adm-btn-line adm-btn-sm" type="button" data-edit="${esc(p.id)}">Editar</button>
              <button class="adm-btn adm-btn-line adm-btn-sm" type="button" data-dup="${esc(p.id)}" title="Duplicar">Duplicar</button>
              <button class="adm-btn adm-btn-danger adm-btn-sm" type="button" data-del="${esc(p.id)}" data-code="${esc(p.code)}">Eliminar</button>
            </div>
          </td>
        </tr>
      `;
    })
    .join('');
}

prodSearch.addEventListener('input', renderProducts);
prodCatFilter.addEventListener('change', renderProducts);
prodStockFilter.addEventListener('change', renderProducts);

selectAllProds.addEventListener('change', () => {
  const list = getFilteredProducts();
  if (selectAllProds.checked) list.forEach((p) => selectedProdIds.add(p.id));
  else selectedProdIds.clear();
  renderProducts();
  renderBulkBar();
});

prodTableBody.addEventListener('change', async (e) => {
  const el = e.target as HTMLElement;
  const sel = el.closest<HTMLInputElement>('[data-sel]');
  if (sel) {
    if (sel.checked) selectedProdIds.add(sel.dataset.sel!);
    else selectedProdIds.delete(sel.dataset.sel!);
    renderBulkBar();
    return;
  }
  const priceInput = el.closest<HTMLInputElement>('[data-inline-price]');
  if (priceInput) {
    const p = products.find((x) => x.id === priceInput.dataset.inlinePrice);
    if (!p) return;
    const raw = priceInput.value.trim();
    const priceUsd = raw === '' ? null : Math.max(0, Number(raw));
    try {
      await upsertProduct({ ...p, priceUsd }, SEED);
      p.priceUsd = priceUsd;
      toast(`Precio de ${p.code} actualizado.`);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'No se pudo actualizar el precio.', true);
    }
  }
});

prodTableBody.addEventListener('click', async (e) => {
  const target = e.target as HTMLElement;

  const moveBtn = target.closest<HTMLButtonElement>('[data-move-prod]');
  if (moveBtn) {
    const id = moveBtn.dataset.moveProd!;
    const dir = Number(moveBtn.dataset.dir);
    const list = getFilteredProducts();
    const idx = list.findIndex((p) => p.id === id);
    const swapIdx = idx + dir;
    if (idx < 0 || swapIdx < 0 || swapIdx >= list.length) return;
    const a = list[idx];
    const b = list[swapIdx];
    const orderA = a.sortOrder;
    const orderB = b.sortOrder === orderA ? orderA + dir : b.sortOrder;
    try {
      await Promise.all([
        upsertProduct({ ...a, sortOrder: orderB }, SEED),
        upsertProduct({ ...b, sortOrder: orderA }, SEED),
      ]);
      await refreshAll();
      toast('Orden actualizado.');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Error al reordenar.', true);
    }
    return;
  }

  const stockBtn = target.closest<HTMLButtonElement>('[data-toggle-stock]');
  if (stockBtn) {
    const p = products.find((x) => x.id === stockBtn.dataset.toggleStock);
    if (!p) return;
    try {
      await upsertProduct({ ...p, inStock: !p.inStock }, SEED);
      await refreshAll();
      toast(`${p.code} marcado como ${!p.inStock ? 'En stock' : 'Agotado'}.`);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Error al cambiar stock.', true);
    }
    return;
  }

  const activeBtn = target.closest<HTMLButtonElement>('[data-toggle-active]');
  if (activeBtn) {
    const p = products.find((x) => x.id === activeBtn.dataset.toggleActive);
    if (!p) return;
    try {
      await upsertProduct({ ...p, active: !p.active }, SEED);
      await refreshAll();
      toast(`${p.code} ${!p.active ? 'visible' : 'oculto'}.`);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Error al cambiar visibilidad.', true);
    }
    return;
  }

  const editBtn = target.closest<HTMLButtonElement>('[data-edit]');
  if (editBtn) {
    const found = products.find((p) => p.id === editBtn.dataset.edit);
    if (found) openProductModal(found);
    return;
  }

  const dupBtn = target.closest<HTMLButtonElement>('[data-dup]');
  if (dupBtn) {
    const src = products.find((p) => p.id === dupBtn.dataset.dup);
    if (src) {
      openProductModal({
        ...src,
        id: '',
        code: `${src.code}-COPIA`,
        sortOrder: src.sortOrder + 1,
      });
    }
    return;
  }

  const delBtn = target.closest<HTMLButtonElement>('[data-del]');
  if (delBtn) {
    const id = delBtn.dataset.del!;
    const code = delBtn.dataset.code || id;
    if (!confirm(`¿Eliminar el producto ${code}?`)) return;
    try {
      await removeProduct(id, SEED);
      selectedProdIds.delete(id);
      await refreshAll();
      toast(`Producto ${code} eliminado.`);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'No se pudo eliminar.', true);
    }
  }
});

// Acciones masivas
const runBulk = async (patch: Parameters<typeof bulkUpdateProducts>[1], msg: string) => {
  const targets = products.filter((p) => selectedProdIds.has(p.id));
  if (!targets.length) return;
  try {
    await bulkUpdateProducts(targets, patch, SEED);
    selectedProdIds.clear();
    selectAllProds.checked = false;
    await refreshAll();
    toast(msg);
  } catch (err) {
    toast(err instanceof Error ? err.message : 'Error en acción masiva.', true);
  }
};

$('#bulkCatSelect').addEventListener('change', (e) => {
  const val = (e.target as HTMLSelectElement).value;
  if (!val) return;
  runBulk({ cat: val }, `Movidos a "${catLabelOf(val)}".`);
  (e.target as HTMLSelectElement).value = '';
});
$('#bulkTagSelect').addEventListener('change', (e) => {
  const val = (e.target as HTMLSelectElement).value;
  if (!val) return;
  runBulk({ addTag: val }, `Etiqueta "${val}" asignada.`);
  (e.target as HTMLSelectElement).value = '';
});
$('#bulkInStockBtn').addEventListener('click', () => runBulk({ inStock: true }, 'Marcados en stock.'));
$('#bulkOutStockBtn').addEventListener('click', () => runBulk({ inStock: false }, 'Marcados agotados.'));
$('#bulkHideBtn').addEventListener('click', () => runBulk({ active: false }, 'Productos ocultados.'));
$('#bulkClearBtn').addEventListener('click', () => {
  selectedProdIds.clear();
  selectAllProds.checked = false;
  renderProducts();
  renderBulkBar();
});

$('#importSeedBtn').addEventListener('click', async () => {
  if (!confirm(`¿Importar/actualizar los ${SEED.length} productos base del catálogo en ${live ? 'Supabase' : 'modo local'}?`)) return;
  try {
    const count = await importSeedProductsToSupabase(SEED);
    await refreshAll();
    toast(`${count} productos sincronizados.`);
  } catch (err) {
    toast(err instanceof Error ? err.message : 'No se pudo importar.', true);
  }
});

$('#exportProdsCsvBtn').addEventListener('click', () => {
  const list = getFilteredProducts();
  if (!list.length) return toast('No hay productos para exportar.', true);
  downloadCsv(`redd-productos-${new Date().toISOString().slice(0, 10)}.csv`, buildProductsCsv(list, categories));
  toast(`Exportados ${list.length} productos a CSV.`);
});

/* ───────── MODAL PRODUCTO + ESTÁNDAR + VISTA PREVIA EN VIVO ───────── */
const prodDialog = $<HTMLDialogElement>('#prodDialog');
const prodForm = $<HTMLFormElement>('#prodForm');
const pfPreview = $<HTMLImageElement>('#pfPreview');
const pfFile = $<HTMLInputElement>('#pfFile');
const pfUploadStatus = $('#pfUploadStatus');
const pfError = $('#pfError');
const pfCat = $<HTMLSelectElement>('#pfCat');
const pfStdBox = $('#pfStdBox');
const pfStdFields = $('#pfStdFields');
const pfTagPicker = $('#pfTagPicker');
const pfLivePreview = $('#pfLivePreview');

function renderCategoryStdInputs(catSlug: string, values: Record<string, string> = {}) {
  const cat = categories.find((c) => c.slug === catSlug);
  const fields = cat?.specFields ?? [];
  if (!fields.length) {
    pfStdBox.hidden = true;
    pfStdFields.innerHTML = '';
    return;
  }
  pfStdBox.hidden = false;
  $('#pfStdTitle').textContent = `Estándar de ${cat?.label ?? catSlug}`;
  pfStdFields.innerHTML = fields
    .map((f) => {
      const listId = `dl-${f.key}`;
      const dl = f.options?.length
        ? `<datalist id="${esc(listId)}">${f.options.map((o) => `<option value="${esc(o)}"></option>`).join('')}</datalist>`
        : '';
      return `
        <div class="adm-field">
          <label for="std-${esc(f.key)}">${esc(f.label)}</label>
          <input
            id="std-${esc(f.key)}"
            type="text"
            data-std-key="${esc(f.key)}"
            placeholder="${esc(f.placeholder || '')}"
            value="${esc(values[f.key] || '')}"
            ${f.options?.length ? `list="${esc(listId)}"` : ''}
          />
          ${dl}
        </div>
      `;
    })
    .join('');
}

function renderTagPicker(selected: string[] = []) {
  const selSet = new Set(selected);
  pfTagPicker.innerHTML = tags
    .map(
      (tg) => `
        <label class="tag-pick-chip">
          <input type="checkbox" name="pfTags" value="${esc(tg.slug)}" ${selSet.has(tg.slug) ? 'checked' : ''} />
          <span style="background:${esc(sanitizeHexColor(tg.bgColor))};color:${esc(sanitizeHexColor(tg.textColor, '#ffffff'))}">${esc(tg.name)}</span>
        </label>
      `,
    )
    .join('');
}

function readProductDraftFromForm(): CatalogProduct {
  const code = $<HTMLInputElement>('#pfCode').value.trim().toUpperCase() || 'RD-XXXX';
  const name = $<HTMLInputElement>('#pfName').value.trim() || 'Nombre del modelo';
  const cat = pfCat.value || categories[0]?.slug || 'cargadores';
  const specs = $<HTMLTextAreaElement>('#pfSpecs')
    .value.split(/[\/\n]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const specValues: Record<string, string> = {};
  pfStdFields.querySelectorAll<HTMLInputElement>('[data-std-key]').forEach((inp) => {
    const val = inp.value.trim();
    if (val) specValues[inp.dataset.stdKey!] = val;
  });
  const selectedTags = Array.from(
    pfTagPicker.querySelectorAll<HTMLInputElement>('input[name="pfTags"]:checked'),
  ).map((cb) => cb.value);
  const pcsStr = $<HTMLInputElement>('#pfPcs').value.trim();
  const priceStr = $<HTMLInputElement>('#pfPrice').value.trim();
  return {
    id: editingProdId || 'preview',
    code,
    name,
    desc: name,
    specs,
    cat,
    pcs: pcsStr !== '' ? Math.max(0, Math.round(Number(pcsStr))) : null,
    priceUsd: priceStr !== '' ? Math.max(0, Number(priceStr)) : null,
    showPricePublic: $<HTMLInputElement>('#pfShowPrice').checked,
    imagePath: currentProdImgPath || withBase('/logo.svg'),
    imageUrl: currentProdImgUrl || currentProdImgPath || withBase('/logo.svg'),
    inStock: $<HTMLInputElement>('#pfStock').checked,
    isNew: selectedTags.includes('nuevo'),
    featured: false,
    sortOrder: Number($<HTMLInputElement>('#pfOrder').value || 0),
    active: $<HTMLInputElement>('#pfActive').checked,
    tags: selectedTags,
    specValues,
  };
}

function buildLiveProductCardHtml(p: CatalogProduct, settings: SiteSettingsRecord): string {
  const img = p.imageUrl || p.imagePath || withBase('/logo.svg');
  const specSummary = Array.from(
    new Set([...Object.values(p.specValues ?? {}), ...(p.specs ?? [])]),
  ).filter(Boolean);
  const tagPills = (p.tags ?? [])
    .map((slug) => {
      const tg = tagObjOf(slug);
      if (!tg) return '';
      return `<span class="tag-pill-preview" style="background:${esc(sanitizeHexColor(tg.bgColor))};color:${esc(sanitizeHexColor(tg.textColor, '#ffffff'))}">${esc(tg.name)}</span>`;
    })
    .join('');
  const blocks: Record<CardBlockId, string> = {
    tags: tagPills ? `<div class="pill-row">${tagPills}</div>` : '',
    code: `<p class="live-code">${esc(p.code)}</p>`,
    name: `<p class="live-name">${esc(p.name)}</p>`,
    specs: specSummary.length ? `<p class="live-specs">${esc(specSummary.join(' · '))}</p>` : '',
    price:
      p.showPricePublic && p.priceUsd != null
        ? `<p class="live-price">${esc(formatUsd(p.priceUsd))}</p>`
        : '',
    quote: `<span class="live-quote">${esc(settings.storeConfig.quoteTextEs || 'Cotizar')} ${esc(p.code)}</span>`,
  };
  const metaHtml = settings.cardLayout
    .filter((b) => b.visible)
    .map((b) => blocks[b.id] ?? '')
    .join('');

  return `
    <div class="live-card">
      <div class="live-card-media ${settings.storeConfig.imageFit === 'contain' ? 'is-contain' : ''}">
        <img src="${esc(img)}" alt="${esc(p.code)}" />
        ${settings.storeConfig.showPcs && p.pcs ? `<span class="live-pcs">${p.pcs} PCS</span>` : ''}
      </div>
      <div class="live-meta">${metaHtml}</div>
    </div>
  `;
}

function buildLiveSheetHtml(p: CatalogProduct): string {
  const img = p.imageUrl || p.imagePath || withBase('/logo.svg');
  const cat = categories.find((c) => c.slug === p.cat);
  const rows: [string, string][] = [
    ['Modelo', p.code],
    ['Categoría', cat?.label ?? p.cat],
  ];
  if (cat?.specFields?.length) {
    for (const def of cat.specFields) {
      if (p.specValues[def.key]) rows.push([def.label, p.specValues[def.key]]);
    }
  }
  p.specs.forEach((s) => rows.push(['Extra', s]));
  if (p.pcs != null) rows.push(['Cantidad', `${p.pcs} PCS`]);
  if (p.showPricePublic && p.priceUsd != null) rows.push(['Precio', formatUsd(p.priceUsd)]);
  if (!p.inStock) rows.push(['Disponibilidad', 'Agotado temporalmente']);

  return `
    <div class="live-sheet-card">
      <div class="live-sheet-media"><img src="${esc(img)}" alt="${esc(p.code)}" /></div>
      <div class="live-sheet-body">
        <span style="font-size:0.72rem;font-weight:800;letter-spacing:0.1em;color:var(--red);text-transform:uppercase">${esc(cat?.label ?? p.cat)}</span>
        <b style="font-family:var(--display);font-size:1.5rem;line-height:1">${esc(p.code)}</b>
        <span style="font-weight:600;font-size:0.95rem">${esc(p.name)}</span>
        <ul class="live-sheet-specs">
          ${rows.map(([k, v]) => `<li><span>${esc(k)}</span><span>${esc(v)}</span></li>`).join('')}
        </ul>
      </div>
    </div>
  `;
}

function updateProductLivePreview() {
  const draft = readProductDraftFromForm();
  pfLivePreview.innerHTML =
    pfPreviewMode === 'card'
      ? buildLiveProductCardHtml(draft, siteSettings)
      : buildLiveSheetHtml(draft);
}

function openProductModal(product?: CatalogProduct) {
  pfError.hidden = true;
  pfUploadStatus.textContent = '';
  pfFile.value = '';
  syncCategorySelects();

  if (product) {
    editingProdId = product.id || null;
    $('#prodDialogTitle').textContent = product.id ? `Editar ${product.code}` : `Duplicar ${product.code}`;
    $<HTMLInputElement>('#pfCode').value = product.code;
    pfCat.value = categories.some((c) => c.slug === product.cat)
      ? product.cat
      : categories[0]?.slug ?? 'cargadores';
    $<HTMLInputElement>('#pfName').value = product.name;
    $<HTMLTextAreaElement>('#pfSpecs').value = (product.specs ?? []).join(' / ');
    $<HTMLInputElement>('#pfPcs').value = product.pcs != null ? String(product.pcs) : '';
    $<HTMLInputElement>('#pfPrice').value = product.priceUsd != null ? String(product.priceUsd) : '';
    $<HTMLInputElement>('#pfOrder').value = String(product.sortOrder ?? 0);
    $<HTMLInputElement>('#pfStock').checked = product.inStock !== false;
    $<HTMLInputElement>('#pfShowPrice').checked = Boolean(product.showPricePublic);
    $<HTMLInputElement>('#pfActive').checked = product.active !== false;
    currentProdImgPath = product.imagePath;
    currentProdThumbPath = product.thumbPath || product.imagePath;
    currentProdImgUrl = product.imageUrl || product.imagePath;
    pfPreview.src = currentProdImgUrl || withBase('/logo.svg');
    renderCategoryStdInputs(pfCat.value, product.specValues ?? {});
    renderTagPicker(product.tags ?? (product.isNew ? ['nuevo'] : []));
  } else {
    editingProdId = null;
    $('#prodDialogTitle').textContent = 'Nuevo producto';
    prodForm.reset();
    pfCat.value = categories[0]?.slug ?? 'cargadores';
    $<HTMLInputElement>('#pfOrder').value = '0';
    $<HTMLInputElement>('#pfStock').checked = true;
    $<HTMLInputElement>('#pfShowPrice').checked = false;
    $<HTMLInputElement>('#pfActive').checked = true;
    currentProdImgPath = '';
    currentProdThumbPath = '';
    currentProdImgUrl = '';
    pfPreview.src = withBase('/logo.svg');
    renderCategoryStdInputs(pfCat.value, {});
    renderTagPicker(['nuevo']);
  }

  updateProductLivePreview();
  prodDialog.showModal();
}

pfCat.addEventListener('change', () => {
  const prevValues: Record<string, string> = {};
  pfStdFields.querySelectorAll<HTMLInputElement>('[data-std-key]').forEach((i) => {
    prevValues[i.dataset.stdKey!] = i.value;
  });
  renderCategoryStdInputs(pfCat.value, prevValues);
  updateProductLivePreview();
});

prodForm.addEventListener('input', updateProductLivePreview);
prodForm.addEventListener('change', updateProductLivePreview);

document.querySelectorAll<HTMLButtonElement>('[data-pf-mode]').forEach((btn) => {
  btn.addEventListener('click', () => {
    pfPreviewMode = btn.dataset.pfMode === 'sheet' ? 'sheet' : 'card';
    document.querySelectorAll<HTMLButtonElement>('[data-pf-mode]').forEach((b) => {
      b.setAttribute('aria-pressed', String(b === btn));
    });
    updateProductLivePreview();
  });
});

pfFile.addEventListener('change', async () => {
  const file = pfFile.files?.[0];
  if (!file) return;
  const code = $<HTMLInputElement>('#pfCode').value.trim() || 'nuevo';
  pfUploadStatus.textContent = live ? 'Subiendo foto a Supabase Storage…' : 'Procesando imagen…';
  try {
    const res = await uploadProductImage(code, file, 'products');
    currentProdImgPath = res.path;
    currentProdThumbPath = res.path;
    currentProdImgUrl = res.url;
    pfPreview.src = res.url;
    pfUploadStatus.textContent = live ? 'Foto subida a Supabase Storage.' : 'Foto lista (modo local).';
    updateProductLivePreview();
  } catch (err) {
    pfUploadStatus.textContent = '';
    toast(err instanceof Error ? err.message : 'No se pudo procesar la foto.', true);
  }
});

$('#newProductBtn').addEventListener('click', () => openProductModal());
$('#prodDialogClose').addEventListener('click', () => prodDialog.close());
$('#pfCancel').addEventListener('click', () => prodDialog.close());

prodForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  pfError.hidden = true;
  const draft = readProductDraftFromForm();
  const code = $<HTMLInputElement>('#pfCode').value.trim().toUpperCase();
  const name = $<HTMLInputElement>('#pfName').value.trim();
  if (!code || !name) {
    pfError.textContent = 'Completa el código y el nombre del modelo.';
    pfError.hidden = false;
    return;
  }
  const saveBtn = $<HTMLButtonElement>('#pfSave');
  saveBtn.disabled = true;
  try {
    await upsertProduct(
      {
        ...draft,
        id: editingProdId || undefined,
        code,
        name,
        imagePath: currentProdImgPath || withBase(`/img/${code}.webp`),
        thumbPath: currentProdThumbPath || currentProdImgPath || withBase(`/img/${code}-s.webp`),
        imageUrl: currentProdImgUrl || currentProdImgPath || withBase(`/img/${code}.webp`),
        thumbUrl: currentProdImgUrl || currentProdThumbPath || withBase(`/img/${code}-s.webp`),
      },
      SEED,
    );
    prodDialog.close();
    await refreshAll();
    toast(editingProdId ? `${code} actualizado.` : `${code} guardado.`);
  } catch (err) {
    pfError.textContent = err instanceof Error ? err.message : 'Error al guardar.';
    pfError.hidden = false;
  } finally {
    saveBtn.disabled = false;
  }
});

/* ───────── TAB 2: CATEGORÍAS Y ESTÁNDARES ───────── */
const catCardsAdmin = $('#catCardsAdmin');
const catDialog = $<HTMLDialogElement>('#catDialog');
const catForm = $<HTMLFormElement>('#catForm');
const cfSpecRows = $('#cfSpecRows');

function renderCategories() {
  catCardsAdmin.innerHTML = categories
    .map((c, idx) => {
      const count = products.filter((p) => p.cat === c.slug).length;
      const img = c.coverUrl || withBase(c.coverImage || '/logo.svg');
      const stdPills = (c.specFields ?? [])
        .map((f) => `<span class="pill pill-muted">${esc(f.label)}</span>`)
        .join('');
      return `
        <article class="cat-adm-card">
          <div class="cat-adm-top">
            <img src="${esc(img)}" alt="${esc(c.label)}" />
            <div class="cat-adm-meta">
              <b>${esc(c.label)}</b>
              <small>/${esc(c.slug)} · ${count} modelos · ${c.active ? 'Activa' : 'Oculta'}</small>
            </div>
          </div>
          <p style="margin:0;font-size:0.86rem;color:var(--ink-2)">${esc(c.blurb || 'Sin descripción')}</p>
          <div class="cat-adm-std">
            ${stdPills || '<span class="pill pill-muted">Sin estándar definido</span>'}
          </div>
          <div class="cat-adm-foot">
            <div class="order-btns">
              <button class="order-btn" type="button" data-move-cat="${esc(c.id)}" data-dir="-1" ${idx === 0 ? 'disabled' : ''}>↑</button>
              <button class="order-btn" type="button" data-move-cat="${esc(c.id)}" data-dir="1" ${idx === categories.length - 1 ? 'disabled' : ''}>↓</button>
            </div>
            <div class="row-actions">
              <button class="adm-btn adm-btn-line adm-btn-sm" type="button" data-edit-cat="${esc(c.id)}">Editar y estándar</button>
              <button class="adm-btn adm-btn-danger adm-btn-sm" type="button" data-del-cat="${esc(c.id)}" data-label="${esc(c.label)}">Eliminar</button>
            </div>
          </div>
        </article>
      `;
    })
    .join('');
}

function renderCatSpecRows() {
  if (!draftSpecFields.length) {
    cfSpecRows.innerHTML = '<p style="margin:0;font-size:0.85rem;color:var(--ink-2)">Aún no hay campos. Agrega por ejemplo: “Tipo de conector”, “Potencia (Watts)”, “Longitud”.</p>';
    return;
  }
  cfSpecRows.innerHTML = draftSpecFields
    .map(
      (f, i) => `
        <div class="spec-row-editor" data-spec-idx="${i}">
          <input type="text" data-sf-prop="label" placeholder="Nombre (ej. Potencia)" value="${esc(f.label)}" />
          <input type="text" data-sf-prop="placeholder" placeholder="Ejemplo (ej. 65W)" value="${esc(f.placeholder || '')}" />
          <input type="text" data-sf-prop="options" placeholder="Opciones separadas por coma" value="${esc((f.options ?? []).join(', '))}" />
          <button class="adm-btn adm-btn-danger adm-btn-sm" type="button" data-sf-del="${i}">×</button>
        </div>
      `,
    )
    .join('');
}

function openCategoryModal(cat?: CategoryRecord) {
  $('#cfError').hidden = true;
  $<HTMLInputElement>('#cfFile').value = '';
  if (cat) {
    editingCatId = cat.id;
    $('#catDialogTitle').textContent = `Editar categoría: ${cat.label}`;
    $<HTMLInputElement>('#cfLabel').value = cat.label;
    $<HTMLInputElement>('#cfLabelEn').value = cat.labelEn;
    $<HTMLInputElement>('#cfSlug').value = cat.slug;
    $<HTMLInputElement>('#cfBlurb').value = cat.blurb;
    $<HTMLInputElement>('#cfBlurbEn').value = cat.blurbEn;
    $<HTMLInputElement>('#cfCoverUrl').value = cat.coverImage;
    $<HTMLImageElement>('#cfPreview').src = cat.coverUrl || withBase(cat.coverImage || '/logo.svg');
    $<HTMLInputElement>('#cfActive').checked = cat.active !== false;
    draftSpecFields = (cat.specFields ?? []).map((f) => ({ ...f, options: [...(f.options ?? [])] }));
  } else {
    editingCatId = null;
    $('#catDialogTitle').textContent = 'Nueva categoría';
    catForm.reset();
    $<HTMLInputElement>('#cfActive').checked = true;
    $<HTMLImageElement>('#cfPreview').src = withBase('/logo.svg');
    draftSpecFields = [
      { key: 'conector', label: 'Tipo de conector', placeholder: 'Ej. Tipo C', options: ['Tipo C', 'V8', 'Lightning'] },
      { key: 'potencia', label: 'Potencia / Capacidad', placeholder: 'Ej. 65W / 10000mAh', options: [] },
    ];
  }
  renderCatSpecRows();
  catDialog.showModal();
}

$<HTMLInputElement>('#cfLabel').addEventListener('input', (e) => {
  if (!editingCatId) {
    $<HTMLInputElement>('#cfSlug').value = slugify((e.target as HTMLInputElement).value);
  }
});
$<HTMLInputElement>('#cfCoverUrl').addEventListener('input', (e) => {
  const val = (e.target as HTMLInputElement).value.trim();
  if (val) $<HTMLImageElement>('#cfPreview').src = withBase(val);
});
$<HTMLInputElement>('#cfFile').addEventListener('change', async (e) => {
  const file = (e.target as HTMLInputElement).files?.[0];
  if (!file) return;
  try {
    const slug = $<HTMLInputElement>('#cfSlug').value.trim() || 'cat';
    const res = await uploadProductImage(slug, file, 'categories');
    $<HTMLInputElement>('#cfCoverUrl').value = res.path;
    $<HTMLImageElement>('#cfPreview').src = res.url;
    toast('Portada cargada.');
  } catch (err) {
    toast(err instanceof Error ? err.message : 'Error subiendo portada.', true);
  }
});

$('#cfAddSpecBtn').addEventListener('click', () => {
  draftSpecFields.push({ key: `campo-${Date.now()}`, label: '', placeholder: '', options: [] });
  renderCatSpecRows();
});

cfSpecRows.addEventListener('input', (e) => {
  const inp = e.target as HTMLInputElement;
  const row = inp.closest<HTMLElement>('[data-spec-idx]');
  if (!row) return;
  const idx = Number(row.dataset.specIdx);
  const prop = inp.dataset.sfProp;
  if (prop === 'label') {
    draftSpecFields[idx].label = inp.value;
    draftSpecFields[idx].key = slugify(inp.value) || `campo-${idx}`;
  } else if (prop === 'placeholder') {
    draftSpecFields[idx].placeholder = inp.value;
  } else if (prop === 'options') {
    draftSpecFields[idx].options = inp.value
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }
});
cfSpecRows.addEventListener('click', (e) => {
  const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-sf-del]');
  if (!btn) return;
  draftSpecFields.splice(Number(btn.dataset.sfDel), 1);
  renderCatSpecRows();
});

$('#newCategoryBtn').addEventListener('click', () => openCategoryModal());
$('#catDialogClose').addEventListener('click', () => catDialog.close());
$('#cfCancel').addEventListener('click', () => catDialog.close());

catCardsAdmin.addEventListener('click', async (e) => {
  const target = e.target as HTMLElement;
  const editBtn = target.closest<HTMLButtonElement>('[data-edit-cat]');
  if (editBtn) {
    const found = categories.find((c) => c.id === editBtn.dataset.editCat);
    if (found) openCategoryModal(found);
    return;
  }
  const delBtn = target.closest<HTMLButtonElement>('[data-del-cat]');
  if (delBtn) {
    const id = delBtn.dataset.delCat!;
    const label = delBtn.dataset.label || '';
    if (!confirm(`¿Eliminar la categoría "${label}"?`)) return;
    try {
      await removeCategory(id);
      await refreshAll();
      toast(`Categoría "${label}" eliminada.`);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'No se pudo eliminar.', true);
    }
    return;
  }
  const moveBtn = target.closest<HTMLButtonElement>('[data-move-cat]');
  if (moveBtn) {
    const id = moveBtn.dataset.moveCat!;
    const dir = Number(moveBtn.dataset.dir);
    const idx = categories.findIndex((c) => c.id === id);
    const swapIdx = idx + dir;
    if (idx < 0 || swapIdx < 0 || swapIdx >= categories.length) return;
    const a = categories[idx];
    const b = categories[swapIdx];
    try {
      await Promise.all([
        upsertCategory({ ...a, sortOrder: swapIdx }),
        upsertCategory({ ...b, sortOrder: idx }),
      ]);
      await refreshAll();
      toast('Orden de categorías actualizado.');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Error al reordenar.', true);
    }
  }
});

catForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const label = $<HTMLInputElement>('#cfLabel').value.trim();
  const slug = slugify($<HTMLInputElement>('#cfSlug').value.trim() || label);
  if (!label || !slug) {
    $('#cfError').textContent = 'Escribe un nombre válido para la categoría.';
    $('#cfError').hidden = false;
    return;
  }
  try {
    await upsertCategory({
      id: editingCatId || undefined,
      slug,
      label,
      labelEn: $<HTMLInputElement>('#cfLabelEn').value.trim() || label,
      blurb: $<HTMLInputElement>('#cfBlurb').value.trim(),
      blurbEn: $<HTMLInputElement>('#cfBlurbEn').value.trim(),
      coverImage: $<HTMLInputElement>('#cfCoverUrl').value.trim(),
      specFields: draftSpecFields.filter((f) => f.label.trim()),
      sortOrder: editingCatId
        ? categories.find((c) => c.id === editingCatId)?.sortOrder ?? categories.length
        : categories.length,
      active: $<HTMLInputElement>('#cfActive').checked,
    });
    catDialog.close();
    await refreshAll();
    toast(`Categoría "${label}" guardada.`);
  } catch (err) {
    $('#cfError').textContent = err instanceof Error ? err.message : 'Error al guardar.';
    $('#cfError').hidden = false;
  }
});

/* ───────── TAB 3: ETIQUETAS ───────── */
const tagsGridAdmin = $('#tagsGridAdmin');
const tagDialog = $<HTMLDialogElement>('#tagDialog');
const tagForm = $<HTMLFormElement>('#tagForm');

function renderTags() {
  tagsGridAdmin.innerHTML = tags
    .map(
      (tg) => `
        <article class="tag-adm-card">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:0.5rem">
            <span class="tag-pill-preview" style="background:${esc(sanitizeHexColor(tg.bgColor))};color:${esc(sanitizeHexColor(tg.textColor, '#ffffff'))}">${esc(tg.name)}</span>
            <span class="pill ${tg.active ? 'pill-ok' : 'pill-muted'}">${tg.active ? 'Activa' : 'Oculta'}</span>
          </div>
          <small style="color:var(--ink-2)">EN: ${esc(tg.nameEn || tg.name)} · slug: <code>${esc(tg.slug)}</code></small>
          <div class="row-actions">
            <button class="adm-btn adm-btn-line adm-btn-sm" type="button" data-edit-tag="${esc(tg.id)}">Editar</button>
            <button class="adm-btn adm-btn-danger adm-btn-sm" type="button" data-del-tag="${esc(tg.id)}" data-name="${esc(tg.name)}">Eliminar</button>
          </div>
        </article>
      `,
    )
    .join('');
}

function updateTagPreview() {
  const prev = $('#tfPreview');
  prev.textContent = $<HTMLInputElement>('#tfName').value.trim() || 'ETIQUETA';
  prev.style.background = sanitizeHexColor($<HTMLInputElement>('#tfBg').value);
  prev.style.color = sanitizeHexColor($<HTMLInputElement>('#tfText').value, '#ffffff');
}

function openTagModal(tg?: TagRecord) {
  $('#tfError').hidden = true;
  if (tg) {
    editingTagId = tg.id;
    $('#tagDialogTitle').textContent = `Editar etiqueta: ${tg.name}`;
    $<HTMLInputElement>('#tfName').value = tg.name;
    $<HTMLInputElement>('#tfNameEn').value = tg.nameEn;
    $<HTMLInputElement>('#tfBg').value = tg.bgColor;
    $<HTMLInputElement>('#tfText').value = tg.textColor;
    $<HTMLInputElement>('#tfActive').checked = tg.active !== false;
  } else {
    editingTagId = null;
    $('#tagDialogTitle').textContent = 'Nueva etiqueta';
    tagForm.reset();
    $<HTMLInputElement>('#tfBg').value = '#e10f1a';
    $<HTMLInputElement>('#tfText').value = '#ffffff';
    $<HTMLInputElement>('#tfActive').checked = true;
  }
  updateTagPreview();
  tagDialog.showModal();
}

$('#tfName').addEventListener('input', updateTagPreview);
$('#tfBg').addEventListener('input', updateTagPreview);
$('#tfText').addEventListener('input', updateTagPreview);
$('#newTagBtn').addEventListener('click', () => openTagModal());
$('#tagDialogClose').addEventListener('click', () => tagDialog.close());
$('#tfCancel').addEventListener('click', () => tagDialog.close());

tagsGridAdmin.addEventListener('click', async (e) => {
  const target = e.target as HTMLElement;
  const editBtn = target.closest<HTMLButtonElement>('[data-edit-tag]');
  if (editBtn) {
    const found = tags.find((t) => t.id === editBtn.dataset.editTag);
    if (found) openTagModal(found);
    return;
  }
  const delBtn = target.closest<HTMLButtonElement>('[data-del-tag]');
  if (delBtn) {
    const id = delBtn.dataset.delTag!;
    const name = delBtn.dataset.name || '';
    if (!confirm(`¿Eliminar la etiqueta "${name}"?`)) return;
    try {
      await removeTag(id);
      await refreshAll();
      toast(`Etiqueta "${name}" eliminada.`);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'No se pudo eliminar.', true);
    }
  }
});

tagForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const name = $<HTMLInputElement>('#tfName').value.trim();
  if (!name) {
    $('#tfError').textContent = 'Escribe el nombre de la etiqueta.';
    $('#tfError').hidden = false;
    return;
  }
  try {
    await upsertTag({
      id: editingTagId || undefined,
      slug: editingTagId
        ? tags.find((t) => t.id === editingTagId)?.slug || slugify(name)
        : slugify(name),
      name,
      nameEn: $<HTMLInputElement>('#tfNameEn').value.trim() || name,
      bgColor: $<HTMLInputElement>('#tfBg').value,
      textColor: $<HTMLInputElement>('#tfText').value,
      sortOrder: tags.length,
      active: $<HTMLInputElement>('#tfActive').checked,
    });
    tagDialog.close();
    await refreshAll();
    toast(`Etiqueta "${name}" guardada.`);
  } catch (err) {
    $('#tfError').textContent = err instanceof Error ? err.message : 'Error al guardar.';
    $('#tfError').hidden = false;
  }
});

/* ───────── TAB 4: DISEÑO Y VISTA PREVIA EN TIEMPO REAL ───────── */
const cardLayoutList = $('#cardLayoutList');
const homeSectionsList = $('#homeSectionsList');
const studioFrame = $('#studioFrame');

function readStudioDraft(): SiteSettingsRecord {
  return {
    key: 'default',
    whatsappNumber: $<HTMLInputElement>('#cfgWhatsapp').value.trim() || siteSettings.whatsappNumber,
    currency: 'USD',
    cardLayout: draftCardLayout.map((b) => ({ ...b })),
    homeSections: draftHomeSections.map((s) => ({ ...s })),
    storeConfig: {
      gridCols: $<HTMLSelectElement>('#cfgGridCols').value === '4' ? 4 : 3,
      showPcs: $<HTMLInputElement>('#cfgShowPcs').checked,
      imageFit: $<HTMLSelectElement>('#cfgImageFit').value === 'cover' ? 'cover' : 'contain',
      quoteTextEs: $<HTMLInputElement>('#cfgQuoteEs').value.trim() || 'Cotizar',
      quoteTextEn: $<HTMLInputElement>('#cfgQuoteEn').value.trim() || 'Quote',
    },
  };
}

function renderStudioControls() {
  $<HTMLInputElement>('#cfgWhatsapp').value = siteSettings.whatsappNumber;
  $<HTMLSelectElement>('#cfgGridCols').value = String(siteSettings.storeConfig.gridCols);
  $<HTMLSelectElement>('#cfgImageFit').value = siteSettings.storeConfig.imageFit;
  $<HTMLInputElement>('#cfgQuoteEs').value = siteSettings.storeConfig.quoteTextEs;
  $<HTMLInputElement>('#cfgQuoteEn').value = siteSettings.storeConfig.quoteTextEn;
  $<HTMLInputElement>('#cfgShowPcs').checked = siteSettings.storeConfig.showPcs;

  cardLayoutList.innerHTML = draftCardLayout
    .map(
      (b, idx) => `
        <div class="studio-item">
          <label>
            <input type="checkbox" data-cl-vis="${idx}" ${b.visible ? 'checked' : ''} />
            <span>${esc(CARD_BLOCK_LABEL[b.id] || b.id)}</span>
          </label>
          <div class="order-btns">
            <button class="order-btn" type="button" data-cl-move="${idx}" data-dir="-1" ${idx === 0 ? 'disabled' : ''}>↑</button>
            <button class="order-btn" type="button" data-cl-move="${idx}" data-dir="1" ${idx === draftCardLayout.length - 1 ? 'disabled' : ''}>↓</button>
          </div>
        </div>
      `,
    )
    .join('');

  homeSectionsList.innerHTML = draftHomeSections
    .map(
      (s, idx) => `
        <div class="studio-item">
          <label>
            <input type="checkbox" data-hs-vis="${idx}" ${s.visible ? 'checked' : ''} />
            <span>${esc(HOME_SECTION_LABEL[s.id] || s.id)}</span>
          </label>
          <div class="order-btns">
            <button class="order-btn" type="button" data-hs-move="${idx}" data-dir="-1" ${idx === 0 ? 'disabled' : ''}>↑</button>
            <button class="order-btn" type="button" data-hs-move="${idx}" data-dir="1" ${idx === draftHomeSections.length - 1 ? 'disabled' : ''}>↓</button>
          </div>
        </div>
      `,
    )
    .join('');
}

function renderStudioPreview() {
  const draft = readStudioDraft();
  studioFrame.classList.toggle('is-mobile', studioDevice === 'mobile');
  const sampleCode = $<HTMLSelectElement>('#studioSampleProd').value;
  const primary = products.find((p) => p.code === sampleCode) || products[0];
  const samples = primary
    ? [primary, ...products.filter((p) => p.code !== primary.code).slice(0, draft.storeConfig.gridCols - 1)]
    : [];

  const gridHtml = samples.map((p) => buildLiveProductCardHtml(p, draft)).join('');
  const homeMapHtml = draft.homeSections
    .map(
      (s, i) => `
        <div class="live-sec-pill${s.id === 'hero' ? ' is-hero' : ''}${!s.visible ? ' is-hidden' : ''}">
          <span>${i + 1}. ${esc(HOME_SECTION_LABEL[s.id as HomeSectionId])}</span>
          <span>${s.visible ? 'Visible' : 'Oculta'}</span>
        </div>
      `,
    )
    .join('');

  studioFrame.innerHTML = `
    <div class="live-header">
      <div class="live-header-brand">
        <img src="${withBase('/logo.svg')}" alt="REDD" />
        <span>REDD</span>
      </div>
      <div class="live-header-nav">
        <span>Inicio</span>
        <span>Categorías ▾</span>
        <span>Contáctanos</span>
      </div>
      <span class="live-header-wa">WhatsApp</span>
    </div>
    <div class="live-store-body">
      <div class="live-grid${draft.storeConfig.gridCols === 4 ? ' cols-4' : ''}">${gridHtml}</div>
      <div class="live-home-map">
        <span class="live-home-map-title">Orden de secciones en la página de inicio</span>
        ${homeMapHtml}
      </div>
    </div>
  `;
}

cardLayoutList.addEventListener('change', (e) => {
  const cb = (e.target as HTMLElement).closest<HTMLInputElement>('[data-cl-vis]');
  if (!cb) return;
  draftCardLayout[Number(cb.dataset.clVis)].visible = cb.checked;
  renderStudioPreview();
});
cardLayoutList.addEventListener('click', (e) => {
  const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-cl-move]');
  if (!btn) return;
  const idx = Number(btn.dataset.clMove);
  const to = idx + Number(btn.dataset.dir);
  if (to < 0 || to >= draftCardLayout.length) return;
  [draftCardLayout[idx], draftCardLayout[to]] = [draftCardLayout[to], draftCardLayout[idx]];
  renderStudioControls();
  renderStudioPreview();
});

homeSectionsList.addEventListener('change', (e) => {
  const cb = (e.target as HTMLElement).closest<HTMLInputElement>('[data-hs-vis]');
  if (!cb) return;
  draftHomeSections[Number(cb.dataset.hsVis)].visible = cb.checked;
  renderStudioPreview();
});
homeSectionsList.addEventListener('click', (e) => {
  const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-hs-move]');
  if (!btn) return;
  const idx = Number(btn.dataset.hsMove);
  const to = idx + Number(btn.dataset.dir);
  if (to < 0 || to >= draftHomeSections.length) return;
  [draftHomeSections[idx], draftHomeSections[to]] = [draftHomeSections[to], draftHomeSections[idx]];
  renderStudioControls();
  renderStudioPreview();
});

['#cfgWhatsapp', '#cfgGridCols', '#cfgImageFit', '#cfgQuoteEs', '#cfgQuoteEn', '#cfgShowPcs', '#studioSampleProd'].forEach(
  (sel) => {
    document.querySelector(sel)?.addEventListener('input', renderStudioPreview);
    document.querySelector(sel)?.addEventListener('change', renderStudioPreview);
  },
);

document.querySelectorAll<HTMLButtonElement>('[data-studio-dev]').forEach((btn) => {
  btn.addEventListener('click', () => {
    studioDevice = btn.dataset.studioDev === 'mobile' ? 'mobile' : 'desktop';
    document.querySelectorAll<HTMLButtonElement>('[data-studio-dev]').forEach((b) => {
      b.setAttribute('aria-pressed', String(b === btn));
    });
    renderStudioPreview();
  });
});

$('#saveDesignBtn').addEventListener('click', async () => {
  const btn = $<HTMLButtonElement>('#saveDesignBtn');
  btn.disabled = true;
  try {
    const saved = await saveSiteSettings(readStudioDraft());
    siteSettings = saved;
    sqlBanner.hidden = !live || !isCmsSchemaMissing();
    toast('Diseño guardado y aplicado en la tienda.');
  } catch (err) {
    toast(err instanceof Error ? err.message : 'No se pudo guardar el diseño.', true);
  } finally {
    btn.disabled = false;
  }
});

/* ───────── TAB 5: LEADS ───────── */
const leadSearch = $<HTMLInputElement>('#leadSearch');
const leadStatusFilter = $<HTMLSelectElement>('#leadStatusFilter');
const leadTableBody = $('#leadTableBody');
const leadEmpty = $('#leadEmpty');

function getFilteredLeads() {
  const q = leadSearch.value.trim().toLowerCase();
  const st = leadStatusFilter.value;
  return leads.filter((l) => {
    if (st !== 'all' && l.status !== st) return false;
    if (!q) return true;
    return `${l.name} ${l.email ?? ''} ${l.whatsapp} ${l.city ?? ''} ${l.businessName ?? ''} ${l.productCode ?? ''}`
      .toLowerCase()
      .includes(q);
  });
}

function renderLeads() {
  const list = getFilteredLeads();
  leadEmpty.hidden = list.length > 0;
  leadTableBody.innerHTML = list
    .map((l) => {
      const dt = new Date(l.createdAt);
      const dateStr = Number.isNaN(dt.getTime())
        ? '—'
        : dt.toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' });
      const country = [l.city, l.businessName].filter(Boolean).join(' · ') || '—';
      const digits = digitsOnly(l.whatsapp);
      const waMsg = l.productCode
        ? `Hola ${l.name}, te escribimos de REDD por el modelo "${l.productCode}" que consultaste.`
        : `Hola ${l.name}, te escribimos de REDD por tu registro en Acceso Anticipado. ¡Tenemos novedades para ti!`;
      const waHref = digits ? `https://wa.me/${digits}?text=${encodeURIComponent(waMsg)}` : '#';
      return `
        <tr>
          <td style="white-space:nowrap">${esc(dateStr)}</td>
          <td>
            <div class="prod-name">${esc(l.name)}</div>
            ${l.productCode ? `<div class="prod-sub">Buscó: <strong>${esc(l.productCode)}</strong></div>` : ''}
          </td>
          <td style="white-space:nowrap">${esc(l.email || '—')}</td>
          <td style="white-space:nowrap">${esc(l.whatsapp)}</td>
          <td>${esc(country)}</td>
          <td><span class="pill pill-muted">${esc(SOURCE_LABEL[l.source] || l.source)}</span></td>
          <td>
            <select class="status-select" data-lead-status="${esc(l.id)}" data-status="${esc(l.status)}" aria-label="Estado de ${esc(l.name)}">
              <option value="nuevo" ${l.status === 'nuevo' ? 'selected' : ''}>Nuevo</option>
              <option value="contactado" ${l.status === 'contactado' ? 'selected' : ''}>Contactado</option>
              <option value="cliente" ${l.status === 'cliente' ? 'selected' : ''}>Cliente</option>
            </select>
          </td>
          <td>
            <div class="row-actions">
              ${digits ? `<a class="adm-btn adm-btn-wa adm-btn-sm" href="${esc(waHref)}" target="_blank" rel="noopener">WhatsApp</a>` : ''}
              <button class="adm-btn adm-btn-danger adm-btn-sm" type="button" data-lead-del="${esc(l.id)}">Borrar</button>
            </div>
          </td>
        </tr>
      `;
    })
    .join('');
}

leadSearch.addEventListener('input', renderLeads);
leadStatusFilter.addEventListener('change', renderLeads);

leadTableBody.addEventListener('change', async (e) => {
  const select = (e.target as HTMLElement).closest<HTMLSelectElement>('[data-lead-status]');
  if (!select) return;
  const id = select.dataset.leadStatus!;
  const status = select.value as LeadStatus;
  try {
    await updateLeadStatus(id, status);
    const item = leads.find((l) => l.id === id);
    if (item) item.status = status;
    select.dataset.status = status;
    renderKpis();
    toast('Estado actualizado.');
  } catch (err) {
    toast(err instanceof Error ? err.message : 'Error al actualizar estado.', true);
  }
});

leadTableBody.addEventListener('click', async (e) => {
  const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-lead-del]');
  if (!btn) return;
  const id = btn.dataset.leadDel!;
  if (!confirm('¿Eliminar este registro de lead?')) return;
  try {
    await deleteLead(id);
    leads = leads.filter((l) => l.id !== id);
    renderKpis();
    renderLeads();
    toast('Lead eliminado.');
  } catch (err) {
    toast(err instanceof Error ? err.message : 'Error al eliminar lead.', true);
  }
});

$('#exportCsvBtn').addEventListener('click', () => {
  const filtered = getFilteredLeads();
  if (!filtered.length) return toast('No hay leads para exportar.', true);
  downloadCsv(`redd-leads-${new Date().toISOString().slice(0, 10)}.csv`, buildLeadsCsv(filtered));
  toast(`Exportados ${filtered.length} leads a CSV.`);
});

initAuth();
