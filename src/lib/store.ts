import {
  getSupabase,
  isSupabaseConfigured,
  resolveProductMediaUrl,
  uploadProductMedia,
} from './supabase-client';
import { withBase } from './url';

export type ProductCategory = 'cargadores' | 'cables' | 'audifonos' | 'otros';
export type LeadSource =
  | 'acceso_anticipado'
  | 'busqueda_sin_resultado'
  | 'modal_categoria';
export type LeadStatus = 'nuevo' | 'contactado' | 'cliente';

export interface CatalogProduct {
  id: string;
  code: string;
  name: string;
  desc: string;
  specs: string[];
  cat: ProductCategory;
  pcs: number | null;
  priceUsd: number | null;
  showPricePublic: boolean;
  imagePath: string;
  thumbPath?: string;
  imageUrl?: string;
  thumbUrl?: string;
  inStock: boolean;
  isNew: boolean;
  featured: boolean;
  sortOrder: number;
  active: boolean;
  w?: number;
  h?: number;
}

export interface LeadRecord {
  id: string;
  name: string;
  whatsapp: string;
  email?: string | null;
  businessName?: string | null;
  city?: string | null;
  interests: string[];
  source: LeadSource;
  productCode?: string | null;
  notes?: string | null;
  status: LeadStatus;
  createdAt: string;
}

export interface CreateLeadInput {
  name: string;
  whatsapp: string;
  email?: string;
  businessName?: string;
  city?: string;
  interests: string[];
  source: LeadSource;
  productCode?: string;
  notes?: string;
}

interface ProductRow {
  id: number | string;
  code: string;
  name: string;
  description: string | null;
  specs: string[] | null;
  category: ProductCategory;
  pcs: number | null;
  price_usd: number | string | null;
  show_price_public: boolean;
  image_path: string | null;
  thumb_path: string | null;
  in_stock: boolean;
  is_new: boolean;
  featured: boolean;
  sort_order: number;
  active: boolean;
}

interface LeadRow {
  id: number | string;
  name: string;
  whatsapp: string;
  email: string | null;
  business_name: string | null;
  city: string | null;
  interests: string[] | null;
  source: LeadSource;
  product_code: string | null;
  notes: string | null;
  status: LeadStatus;
  created_at: string;
}

const DEMO_PRODUCTS_KEY = 'redd_demo_products_v1';
const DEMO_LEADS_KEY = 'redd_demo_leads_v1';
export const VIP_JOINED_KEY = 'redd_vip_joined';

export function isDemoMode(): boolean {
  return !isSupabaseConfigured();
}

export function formatUsd(amount: number | null | undefined): string {
  if (amount == null || Number.isNaN(amount)) return '—';
  return `$${amount.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} USD`;
}

export function normalizeWhatsapp(raw: string): string {
  return raw.trim().replace(/[^\d+]/g, '');
}

export function digitsOnly(raw: string): string {
  return raw.replace(/\D/g, '');
}

function readLocalJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeLocalJson<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.warn('No se pudo guardar en localStorage:', err);
    throw new Error(
      'No hay espacio suficiente en el navegador local. Usa imágenes más ligeras o conecta Supabase.',
    );
  }
}

function normalizeSeed(p: CatalogProduct, index: number): CatalogProduct {
  return {
    ...p,
    id: p.id || p.code,
    desc: p.desc ?? '',
    specs: Array.isArray(p.specs) ? p.specs : [],
    pcs: p.pcs ?? null,
    priceUsd: p.priceUsd ?? null,
    showPricePublic: Boolean(p.showPricePublic),
    imagePath: p.imagePath || withBase(`/img/${p.code}.webp`),
    thumbPath: p.thumbPath || withBase(`/img/${p.code}-s.webp`),
    imageUrl: p.imageUrl || p.imagePath || withBase(`/img/${p.code}.webp`),
    thumbUrl: p.thumbUrl || p.thumbPath || p.imagePath || withBase(`/img/${p.code}-s.webp`),
    inStock: p.inStock !== false,
    isNew: Boolean(p.isNew),
    featured: Boolean(p.featured),
    sortOrder: typeof p.sortOrder === 'number' ? p.sortOrder : index,
    active: p.active !== false,
    w: p.w ?? 1000,
    h: p.h ?? 1000,
  };
}

function mapProductRow(row: ProductRow): CatalogProduct {
  const imagePath = row.image_path || withBase(`/img/${row.code}.webp`);
  const thumbPath = row.thumb_path || imagePath || withBase(`/img/${row.code}-s.webp`);
  const priceNum =
    row.price_usd == null || row.price_usd === '' ? null : Number(row.price_usd);
  return {
    id: String(row.id),
    code: row.code,
    name: row.name,
    desc: row.description ?? '',
    specs: Array.isArray(row.specs) ? row.specs : [],
    cat: row.category ?? 'otros',
    pcs: row.pcs ?? null,
    priceUsd: priceNum != null && Number.isFinite(priceNum) ? priceNum : null,
    showPricePublic: Boolean(row.show_price_public),
    imagePath,
    thumbPath,
    imageUrl: resolveProductMediaUrl(imagePath),
    thumbUrl: resolveProductMediaUrl(thumbPath),
    inStock: row.in_stock !== false,
    isNew: Boolean(row.is_new),
    featured: Boolean(row.featured),
    sortOrder: row.sort_order ?? 0,
    active: row.active !== false,
    w: 1000,
    h: 1000,
  };
}

function mapLeadRow(row: LeadRow): LeadRecord {
  return {
    id: String(row.id),
    name: row.name,
    whatsapp: row.whatsapp,
    email: row.email,
    businessName: row.business_name,
    city: row.city,
    interests: Array.isArray(row.interests) ? row.interests : ['Todo'],
    source: row.source ?? 'acceso_anticipado',
    productCode: row.product_code,
    notes: row.notes,
    status: row.status ?? 'nuevo',
    createdAt: row.created_at,
  };
}

export async function loadProducts(
  seedFallback: CatalogProduct[] = [],
  options: { includeInactive?: boolean } = {},
): Promise<CatalogProduct[]> {
  const { includeInactive = false } = options;

  if (isSupabaseConfigured()) {
    const supabase = getSupabase();
    let query = supabase
      .from('products')
      .select('*')
      .order('sort_order', { ascending: true })
      .order('code', { ascending: true });
    if (!includeInactive) {
      query = query.eq('active', true);
    }
    const { data, error } = await query;
    if (error) {
      console.error('Supabase products.select error:', error);
      throw new Error(error.message);
    }
    const rows = (data ?? []) as ProductRow[];
    if (rows.length === 0) {
      return seedFallback.map(normalizeSeed);
    }
    return rows.map(mapProductRow);
  }

  // Modo Local de Prueba
  const stored = readLocalJson<CatalogProduct[] | null>(DEMO_PRODUCTS_KEY, null);
  const list =
    stored && Array.isArray(stored) && stored.length > 0
      ? stored.map(normalizeSeed)
      : seedFallback.map(normalizeSeed);
  const filtered = includeInactive ? list : list.filter((p) => p.active);
  filtered.sort((a, b) => a.sortOrder - b.sortOrder || a.code.localeCompare(b.code));
  return filtered;
}

export async function upsertProduct(
  product: Omit<CatalogProduct, 'id'> & { id?: string },
  seedFallback: CatalogProduct[] = [],
): Promise<CatalogProduct> {
  const cleanCode = product.code.trim().toUpperCase();
  const cleanName = product.name.trim();
  const cleanSpecs = product.specs.map((s) => s.trim()).filter(Boolean);
  const desc =
    product.desc || `${cleanName}${cleanSpecs.length ? ' / ' + cleanSpecs.join(' / ') : ''}`;

  if (isSupabaseConfigured()) {
    const supabase = getSupabase();
    const payload = {
      code: cleanCode,
      name: cleanName,
      description: desc,
      specs: cleanSpecs,
      category: product.cat,
      pcs: product.pcs ?? null,
      price_usd: product.priceUsd ?? null,
      show_price_public: Boolean(product.showPricePublic),
      image_path: product.imagePath,
      thumb_path: product.thumbPath || product.imagePath,
      in_stock: product.inStock !== false,
      is_new: Boolean(product.isNew),
      featured: Boolean(product.featured),
      sort_order: typeof product.sortOrder === 'number' ? product.sortOrder : 0,
      active: product.active !== false,
    };

    const numericId =
      product.id && /^\d+$/.test(product.id) ? Number(product.id) : null;

    const query =
      numericId != null
        ? supabase.from('products').update(payload).eq('id', numericId).select('*').single()
        : supabase.from('products').insert(payload).select('*').single();

    const { data, error } = await query;
    if (error || !data) {
      throw new Error(error?.message || 'No se pudo guardar el producto en Supabase.');
    }
    return mapProductRow(data as ProductRow);
  }

  // Modo Local de Prueba
  const existing = readLocalJson<CatalogProduct[] | null>(DEMO_PRODUCTS_KEY, null);
  const current =
    existing && Array.isArray(existing) && existing.length > 0
      ? existing.map(normalizeSeed)
      : seedFallback.map(normalizeSeed);

  const id = product.id || `local-${cleanCode}-${Date.now()}`;
  const saved: CatalogProduct = normalizeSeed(
    {
      ...product,
      id,
      code: cleanCode,
      name: cleanName,
      specs: cleanSpecs,
      desc,
      imageUrl: product.imageUrl || product.imagePath,
      thumbUrl: product.thumbUrl || product.thumbPath || product.imagePath,
    },
    current.length,
  );

  const idx = current.findIndex((p) => p.id === product.id || p.code === product.id);
  if (idx >= 0) {
    current[idx] = saved;
  } else {
    current.unshift({ ...saved, sortOrder: -1 });
  }
  writeLocalJson(DEMO_PRODUCTS_KEY, current);
  return saved;
}

export async function removeProduct(
  id: string,
  seedFallback: CatalogProduct[] = [],
): Promise<void> {
  if (isSupabaseConfigured()) {
    const supabase = getSupabase();
    const target = /^\d+$/.test(id) ? { col: 'id', val: Number(id) } : { col: 'code', val: id };
    const { error } = await supabase.from('products').delete().eq(target.col, target.val);
    if (error) throw new Error(error.message);
    return;
  }
  const existing = readLocalJson<CatalogProduct[] | null>(DEMO_PRODUCTS_KEY, null);
  const current =
    existing && Array.isArray(existing) && existing.length > 0
      ? existing.map(normalizeSeed)
      : seedFallback.map(normalizeSeed);
  const next = current.filter((p) => p.id !== id && p.code !== id);
  writeLocalJson(DEMO_PRODUCTS_KEY, next);
}

async function resizeImageToDataUrl(file: File, maxDim = 800, quality = 0.82): Promise<string> {
  const bitmapUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('No se pudo leer la imagen.'));
      el.src = bitmapUrl;
    });
    const ratio = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
    const width = Math.max(1, Math.round(img.naturalWidth * ratio));
    const height = Math.max(1, Math.round(img.naturalHeight * ratio));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas no disponible.');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);
    const webp = canvas.toDataURL('image/webp', quality);
    if (webp.startsWith('data:image/webp')) return webp;
    return canvas.toDataURL('image/jpeg', quality);
  } finally {
    URL.revokeObjectURL(bitmapUrl);
  }
}

export async function uploadProductImage(
  code: string,
  file: File,
): Promise<{ path: string; url: string }> {
  const safeCode = (code || 'producto').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '-');
  if (isSupabaseConfigured()) {
    const ext = file.name.split('.').pop()?.toLowerCase() || 'webp';
    const key = `products/${safeCode}-${Date.now()}.${ext}`;
    return uploadProductMedia(key, file, file.type || 'image/webp');
  }
  const dataUrl = await resizeImageToDataUrl(file, 720, 0.8);
  return { path: dataUrl, url: dataUrl };
}

export async function submitLead(input: CreateLeadInput): Promise<LeadRecord> {
  const name = input.name.trim();
  const whatsapp = normalizeWhatsapp(input.whatsapp);
  if (name.length < 2) {
    throw new Error('Escribe tu nombre para registrarte.');
  }
  if (digitsOnly(whatsapp).length < 7) {
    throw new Error('Ingresa un número de WhatsApp válido.');
  }
  const email = input.email?.trim() || '';
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('Ingresa un correo electrónico válido.');
  }
  const interests = input.interests.length > 0 ? input.interests : ['Todo'];
  const createdAt = new Date().toISOString();

  if (isSupabaseConfigured()) {
    const supabase = getSupabase();
    // IMPORTANTE: No usar .select() aquí porque anon no tiene política SELECT en leads (solo INSERT).
    const { error } = await supabase.from('leads').insert({
      name,
      whatsapp,
      email: email || null,
      business_name: input.businessName?.trim() || null,
      city: input.city?.trim() || null,
      interests,
      source: input.source,
      product_code: input.productCode?.trim() || null,
      notes: input.notes?.trim() || null,
      status: 'nuevo',
    });
    if (error) {
      throw new Error(error.message || 'No se pudo guardar tu registro.');
    }
    try {
      localStorage.setItem(VIP_JOINED_KEY, '1');
    } catch {
      // ignore
    }
    return {
      id: `submitted-${Date.now()}`,
      name,
      whatsapp,
      email: email || null,
      businessName: input.businessName?.trim() || null,
      city: input.city?.trim() || null,
      interests,
      source: input.source,
      productCode: input.productCode?.trim() || null,
      notes: input.notes?.trim() || null,
      status: 'nuevo',
      createdAt,
    };
  }

  // Modo Local de Prueba
  const record: LeadRecord = {
    id: `lead-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name,
    whatsapp,
    email: email || null,
    businessName: input.businessName?.trim() || null,
    city: input.city?.trim() || null,
    interests,
    source: input.source,
    productCode: input.productCode?.trim() || null,
    notes: input.notes?.trim() || null,
    status: 'nuevo',
    createdAt,
  };
  const leads = readLocalJson<LeadRecord[]>(DEMO_LEADS_KEY, []);
  leads.unshift(record);
  writeLocalJson(DEMO_LEADS_KEY, leads);
  try {
    localStorage.setItem(VIP_JOINED_KEY, '1');
  } catch {
    // ignore
  }
  return record;
}

export async function loadLeads(): Promise<LeadRecord[]> {
  if (isSupabaseConfigured()) {
    const supabase = getSupabase();
    const { data, error } = await supabase
      .from('leads')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) {
      throw new Error(error.message);
    }
    return ((data ?? []) as LeadRow[]).map(mapLeadRow);
  }
  const leads = readLocalJson<LeadRecord[]>(DEMO_LEADS_KEY, []);
  leads.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return leads;
}

export async function updateLeadStatus(id: string, status: LeadStatus): Promise<void> {
  if (isSupabaseConfigured()) {
    const supabase = getSupabase();
    const targetId = /^\d+$/.test(id) ? Number(id) : id;
    const { error } = await supabase.from('leads').update({ status }).eq('id', targetId);
    if (error) throw new Error(error.message);
    return;
  }
  const leads = readLocalJson<LeadRecord[]>(DEMO_LEADS_KEY, []);
  const target = leads.find((l) => l.id === id);
  if (target) {
    target.status = status;
    writeLocalJson(DEMO_LEADS_KEY, leads);
  }
}

export async function deleteLead(id: string): Promise<void> {
  if (isSupabaseConfigured()) {
    const supabase = getSupabase();
    const targetId = /^\d+$/.test(id) ? Number(id) : id;
    const { error } = await supabase.from('leads').delete().eq('id', targetId);
    if (error) throw new Error(error.message);
    return;
  }
  const leads = readLocalJson<LeadRecord[]>(DEMO_LEADS_KEY, []);
  writeLocalJson(
    DEMO_LEADS_KEY,
    leads.filter((l) => l.id !== id),
  );
}

function escapeCsvCell(value: unknown): string {
  const s = value == null ? '' : String(value);
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export const SOURCE_LABEL: Record<LeadSource, string> = {
  acceso_anticipado: 'Acceso Anticipado',
  busqueda_sin_resultado: 'Búsqueda sin resultado',
  modal_categoria: 'Lista VIP (categoría)',
};

export const STATUS_LABEL: Record<LeadStatus, string> = {
  nuevo: 'Nuevo',
  contactado: 'Contactado',
  cliente: 'Cliente',
};

export function buildLeadsCsv(leads: LeadRecord[]): string {
  const header = [
    'Fecha',
    'Nombre',
    'Correo',
    'WhatsApp',
    'País',
    'Origen',
    'Código buscado',
    'Estado',
    'Notas',
  ];
  const rows = leads.map((l) => {
    const date = new Date(l.createdAt);
    const dateStr = Number.isNaN(date.getTime())
      ? l.createdAt
      : date.toLocaleString('es-ES');
    const country = [l.city, l.businessName].filter(Boolean).join(' · ');
    return [
      dateStr,
      l.name,
      l.email ?? '',
      l.whatsapp,
      country,
      SOURCE_LABEL[l.source] ?? l.source,
      l.productCode ?? '',
      STATUS_LABEL[l.status] ?? l.status,
      l.notes ?? '',
    ]
      .map(escapeCsvCell)
      .join(',');
  });
  return '\uFEFF' + [header.map(escapeCsvCell).join(','), ...rows].join('\r\n');
}

export function resetDemoStore(): void {
  localStorage.removeItem(DEMO_PRODUCTS_KEY);
  localStorage.removeItem(DEMO_LEADS_KEY);
  localStorage.removeItem(VIP_JOINED_KEY);
}
