import {
  adminSignIn,
  adminSignOut,
  getAdminUser,
  isSupabaseConfigured,
} from '../lib/supabase-client';
import { CAT_LABEL } from '../lib/format';
import { withBase } from '../lib/url';
import {
  SOURCE_LABEL,
  buildLeadsCsv,
  deleteLead,
  digitsOnly,
  formatUsd,
  loadLeads,
  loadProducts,
  removeProduct,
  resetDemoStore,
  updateLeadStatus,
  uploadProductImage,
  upsertProduct,
  type CatalogProduct,
  type LeadRecord,
  type LeadStatus,
  type ProductCategory,
} from '../lib/store';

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
const DEMO_SESSION_KEY = 'redd_admin_demo_session';

const $ = <T extends HTMLElement>(s: string) => document.querySelector(s) as T;
const esc = (s: string | null | undefined) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

let products: CatalogProduct[] = [];
let leads: LeadRecord[] = [];
let editingId: string | null = null;
let currentImagePath = '';
let currentThumbPath = '';
let currentImageUrl = '';
let toastTimer: number | undefined;

function toast(msg: string, isErr = false) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.toggle('is-err', isErr);
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    el.hidden = true;
  }, 3200);
}

/* ───────── modo / header ───────── */
const modePill = $('#modePill');
if (live) {
  modePill.textContent = 'Supabase conectado';
  modePill.classList.add('is-live');
} else {
  modePill.textContent = 'Modo Local de Prueba';
}

/* ───────── auth gate ───────── */
const authGate = $('#authGate');
const demoGate = $('#demoGate');
const loginGate = $('#loginGate');
const dashboard = $('#dashboard');
const logoutBtn = $('#logoutBtn');
const demoBanner = $('#demoBanner');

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

async function initAuth() {
  if (!live) {
    if (sessionStorage.getItem(DEMO_SESSION_KEY) === '1') {
      await enterDashboard();
    } else {
      showGate('demo');
    }
    return;
  }
  const user = await getAdminUser();
  if (user && user.isAdmin) {
    await enterDashboard();
  } else {
    showGate('login');
  }
}

$('#enterDemoBtn').addEventListener('click', async () => {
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
  if (live) {
    await adminSignOut();
    showGate('login');
  } else {
    sessionStorage.removeItem(DEMO_SESSION_KEY);
    showGate('demo');
  }
});

$('#resetDemoBtn').addEventListener('click', async () => {
  if (!confirm('¿Restaurar el catálogo y borrar los leads de prueba guardados en este navegador?')) {
    return;
  }
  resetDemoStore();
  await refreshAll();
  toast('Datos de prueba restaurados.');
});

/* ───────── tabs ───────── */
const tabProducts = $('#tabProducts');
const tabLeads = $('#tabLeads');
const panelProducts = $('#panelProducts');
const panelLeads = $('#panelLeads');

function switchTab(which: 'products' | 'leads') {
  const isProd = which === 'products';
  tabProducts.setAttribute('aria-selected', String(isProd));
  tabLeads.setAttribute('aria-selected', String(!isProd));
  panelProducts.hidden = !isProd;
  panelLeads.hidden = isProd;
}
tabProducts.addEventListener('click', () => switchTab('products'));
tabLeads.addEventListener('click', () => switchTab('leads'));

/* ───────── data loading & KPIs ───────── */
async function refreshAll() {
  try {
    const [pList, lList] = await Promise.all([
      loadProducts(SEED, { includeInactive: true }),
      loadLeads(),
    ]);
    products = pList;
    leads = lList;
    renderKpis();
    renderProducts();
    renderLeads();
  } catch (err) {
    toast(err instanceof Error ? err.message : 'Error al cargar datos.', true);
  }
}

function renderKpis() {
  const activeCount = products.filter((p) => p.active).length;
  const newCount = products.filter((p) => p.isNew).length;
  const outCount = products.filter((p) => !p.inStock).length;
  const newLeads = leads.filter((l) => l.status === 'nuevo').length;
  $('#kpiProducts').textContent = String(activeCount);
  $('#kpiNew').textContent = String(newCount);
  $('#kpiOut').textContent = String(outCount);
  $('#kpiLeads').textContent = `${newLeads} / ${leads.length}`;
  $('#tabProdCount').textContent = String(products.length);
  $('#tabLeadCount').textContent = String(leads.length);
}

/* ───────── productos table ───────── */
const prodSearch = $<HTMLInputElement>('#prodSearch');
const prodCatFilter = $<HTMLSelectElement>('#prodCatFilter');
const prodTableBody = $('#prodTableBody');
const prodEmpty = $('#prodEmpty');

function getFilteredProducts() {
  const q = prodSearch.value.trim().toLowerCase();
  const cat = prodCatFilter.value;
  return products.filter((p) => {
    if (cat !== 'all' && p.cat !== cat) return false;
    if (!q) return true;
    return `${p.code} ${p.name} ${p.specs.join(' ')}`.toLowerCase().includes(q);
  });
}

function renderProducts() {
  const list = getFilteredProducts();
  prodEmpty.hidden = list.length > 0;
  prodTableBody.innerHTML = list
    .map((p) => {
      const thumb = p.thumbUrl || p.imageUrl || p.imagePath || withBase('/logo.svg');
      const pills: string[] = [];
      if (!p.active) pills.push('<span class="pill pill-muted">Oculto</span>');
      else if (p.inStock) pills.push('<span class="pill pill-ok">En stock</span>');
      else pills.push('<span class="pill pill-dark">Agotado</span>');
      if (p.isNew) pills.push('<span class="pill pill-red">Nuevo</span>');
      pills.push(
        p.showPricePublic
          ? '<span class="pill pill-ok">Precio público</span>'
          : '<span class="pill pill-muted">Solo WhatsApp</span>',
      );
      return `
        <tr>
          <td><img class="prod-thumb" src="${esc(thumb)}" alt="${esc(p.code)}" loading="lazy" /></td>
          <td><span class="prod-code">${esc(p.code)}</span></td>
          <td>
            <div class="prod-name">${esc(p.name)}</div>
            ${p.specs.length ? `<div class="prod-sub">${esc(p.specs.join(' · '))}</div>` : ''}
          </td>
          <td>${esc(CAT_LABEL[p.cat] || p.cat)}</td>
          <td>${p.pcs != null ? `${p.pcs}` : '—'}</td>
          <td class="price-cell">${p.priceUsd != null ? esc(formatUsd(p.priceUsd)) : '<span class="price-empty">Sin precio</span>'}</td>
          <td><div class="pill-row">${pills.join('')}</div></td>
          <td>
            <div class="row-actions">
              <button class="adm-btn adm-btn-line adm-btn-sm" type="button" data-edit="${esc(p.id)}">Editar</button>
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

/* ───────── modal crear / editar producto ───────── */
const prodDialog = $<HTMLDialogElement>('#prodDialog');
const prodForm = $<HTMLFormElement>('#prodForm');
const pfPreview = $<HTMLImageElement>('#pfPreview');
const pfFile = $<HTMLInputElement>('#pfFile');
const pfUploadStatus = $('#pfUploadStatus');
const pfError = $('#pfError');
const uploadZone = $('#uploadZone');

function openProductModal(product?: CatalogProduct) {
  pfError.hidden = true;
  pfUploadStatus.textContent = '';
  pfFile.value = '';
  if (product) {
    editingId = product.id;
    $('#prodDialogTitle').textContent = `Editar ${product.code}`;
    $<HTMLInputElement>('#pfCode').value = product.code;
    $<HTMLSelectElement>('#pfCat').value = product.cat;
    $<HTMLInputElement>('#pfName').value = product.name;
    $<HTMLTextAreaElement>('#pfSpecs').value = product.specs.join(' / ');
    $<HTMLInputElement>('#pfPcs').value = product.pcs != null ? String(product.pcs) : '';
    $<HTMLInputElement>('#pfPrice').value = product.priceUsd != null ? String(product.priceUsd) : '';
    $<HTMLInputElement>('#pfOrder').value = String(product.sortOrder ?? 0);
    $<HTMLInputElement>('#pfStock').checked = product.inStock !== false;
    $<HTMLInputElement>('#pfNew').checked = Boolean(product.isNew);
    $<HTMLInputElement>('#pfShowPrice').checked = Boolean(product.showPricePublic);
    $<HTMLInputElement>('#pfActive').checked = product.active !== false;
    currentImagePath = product.imagePath;
    currentThumbPath = product.thumbPath || product.imagePath;
    currentImageUrl = product.imageUrl || product.imagePath;
    pfPreview.src = currentImageUrl || withBase('/logo.svg');
  } else {
    editingId = null;
    $('#prodDialogTitle').textContent = 'Nuevo producto';
    prodForm.reset();
    $<HTMLInputElement>('#pfOrder').value = '0';
    $<HTMLInputElement>('#pfStock').checked = true;
    $<HTMLInputElement>('#pfNew').checked = true;
    $<HTMLInputElement>('#pfShowPrice').checked = false;
    $<HTMLInputElement>('#pfActive').checked = true;
    currentImagePath = '';
    currentThumbPath = '';
    currentImageUrl = '';
    pfPreview.src = withBase('/logo.svg');
  }
  prodDialog.showModal();
}

async function handleImageUpload(file: File) {
  if (!file.type.startsWith('image/')) {
    toast('Selecciona un archivo de imagen válido.', true);
    return;
  }
  const code = $<HTMLInputElement>('#pfCode').value.trim() || 'nuevo';
  pfUploadStatus.textContent = live ? 'Subiendo foto a Supabase Storage…' : 'Procesando imagen…';
  try {
    const res = await uploadProductImage(code, file);
    currentImagePath = res.path;
    currentThumbPath = res.path;
    currentImageUrl = res.url;
    pfPreview.src = res.url;
    pfUploadStatus.textContent = live ? 'Foto subida a Supabase Storage.' : 'Foto lista (modo local).';
  } catch (err) {
    pfUploadStatus.textContent = '';
    toast(err instanceof Error ? err.message : 'No se pudo procesar la foto.', true);
  }
}

pfFile.addEventListener('change', () => {
  const file = pfFile.files?.[0];
  if (file) handleImageUpload(file);
});
uploadZone.addEventListener('dragover', (e) => {
  e.preventDefault();
  uploadZone.classList.add('is-drag');
});
uploadZone.addEventListener('dragleave', () => uploadZone.classList.remove('is-drag'));
uploadZone.addEventListener('drop', (e) => {
  e.preventDefault();
  uploadZone.classList.remove('is-drag');
  const file = e.dataTransfer?.files?.[0];
  if (file) handleImageUpload(file);
});

$('#newProductBtn').addEventListener('click', () => openProductModal());
$('#prodDialogClose').addEventListener('click', () => prodDialog.close());
$('#pfCancel').addEventListener('click', () => prodDialog.close());

prodTableBody.addEventListener('click', async (e) => {
  const target = e.target as HTMLElement;
  const editBtn = target.closest<HTMLButtonElement>('[data-edit]');
  if (editBtn) {
    const found = products.find((p) => p.id === editBtn.dataset.edit);
    if (found) openProductModal(found);
    return;
  }
  const delBtn = target.closest<HTMLButtonElement>('[data-del]');
  if (delBtn) {
    const id = delBtn.dataset.del!;
    const code = delBtn.dataset.code || id;
    if (!confirm(`¿Eliminar el producto ${code}? Esta acción no se puede deshacer.`)) return;
    try {
      await removeProduct(id, SEED);
      await refreshAll();
      toast(`Producto ${code} eliminado.`);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'No se pudo eliminar.', true);
    }
  }
});

prodForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  pfError.hidden = true;
  const code = $<HTMLInputElement>('#pfCode').value.trim().toUpperCase();
  const name = $<HTMLInputElement>('#pfName').value.trim();
  const cat = $<HTMLSelectElement>('#pfCat').value as ProductCategory;
  const specsRaw = $<HTMLTextAreaElement>('#pfSpecs').value;
  const specs = specsRaw
    .split(/[\/\n]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const pcsStr = $<HTMLInputElement>('#pfPcs').value.trim();
  const priceStr = $<HTMLInputElement>('#pfPrice').value.trim();
  const orderStr = $<HTMLInputElement>('#pfOrder').value.trim();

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
        id: editingId || undefined,
        code,
        name,
        desc: `${name}${specs.length ? ' / ' + specs.join(' / ') : ''}`,
        specs,
        cat,
        pcs: pcsStr !== '' ? Math.max(0, Math.round(Number(pcsStr))) : null,
        priceUsd: priceStr !== '' ? Math.max(0, Number(priceStr)) : null,
        showPricePublic: $<HTMLInputElement>('#pfShowPrice').checked,
        imagePath: currentImagePath || withBase(`/img/${code}.webp`),
        thumbPath: currentThumbPath || currentImagePath || withBase(`/img/${code}-s.webp`),
        imageUrl: currentImageUrl || currentImagePath || withBase(`/img/${code}.webp`),
        thumbUrl: currentImageUrl || currentThumbPath || withBase(`/img/${code}-s.webp`),
        inStock: $<HTMLInputElement>('#pfStock').checked,
        isNew: $<HTMLInputElement>('#pfNew').checked,
        featured: false,
        sortOrder: orderStr !== '' ? Math.round(Number(orderStr)) : 0,
        active: $<HTMLInputElement>('#pfActive').checked,
      },
      SEED,
    );
    prodDialog.close();
    await refreshAll();
    toast(editingId ? `${code} actualizado.` : `${code} creado correctamente.`);
  } catch (err) {
    pfError.textContent =
      err instanceof Error ? err.message : 'No se pudo guardar el producto.';
    pfError.hidden = false;
  } finally {
    saveBtn.disabled = false;
  }
});

/* ───────── leads table ───────── */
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
  if (filtered.length === 0) {
    toast('No hay leads para exportar.', true);
    return;
  }
  const csv = buildLeadsCsv(filtered);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const today = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `redd-leads-${today}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  toast(`Exportados ${filtered.length} leads a CSV.`);
});

initAuth();
