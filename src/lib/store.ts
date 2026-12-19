import {
  DEFAULT_CARD_LAYOUT,
  DEFAULT_CATEGORIES,
  DEFAULT_HOME_SECTIONS,
  DEFAULT_SITE_SETTINGS,
  DEFAULT_STORE_CONFIG,
  DEFAULT_TAGS,
  normalizeLayout,
  slugify,
  type CardBlockId,
  type CategoryRecord,
  type HomeSectionId,
  type LayoutBlock,
  type SiteSettingsRecord,
  type SpecFieldDef,
  type StoreConfig,
  type TagRecord,
} from './cms-defaults';
import {
  getSupabase,
  isSupabaseConfigured,
  resolveProductMediaUrl,
  uploadProductMedia,
} from './supabase-client';
import { withBase } from './url';

export type {
  CardBlockId,
  CategoryRecord,
  HomeSectionId,
  LayoutBlock,
  SiteSettingsRecord,
  SpecFieldDef,
  StoreConfig,
  TagRecord,
};

export type ProductCategory = string;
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
  cat: string;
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
  tags: string[];
  specValues: Record<string, string>;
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
  category: string;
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
  tags?: string[] | null;
  spec_values?: Record<string, string> | null;
}

interface CategoryRow {
  id: number | string;
  slug: string;
  label: string;
  label_en: string | null;
  blurb: string | null;
  blurb_en: string | null;
  cover_image: string | null;
  spec_fields: SpecFieldDef[] | null;
  sort_order: number;
  active: boolean;
}

interface TagRow {
  id: number | string;
  slug: string;
  name: string;
  name_en: string | null;
  bg_color: string | null;
  text_color: string | null;
  sort_order: number;
  active: boolean;
}

interface SiteSettingsRow {
  key: string;
  whatsapp_number: string | null;
  currency: string | null;
  card_layout?: LayoutBlock<CardBlockId>[] | null;
  home_sections?: LayoutBlock<HomeSectionId>[] | null;
  store_config?: Partial<StoreConfig> | null;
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
const DEMO_CATEGORIES_KEY = 'redd_demo_categories_v1';
const DEMO_TAGS_KEY = 'redd_demo_tags_v1';
const DEMO_SETTINGS_KEY = 'redd_demo_settings_v1';
const LEAD_COOLDOWN_KEY = 'redd_lead_cooldown_at';
const LEAD_COOLDOWN_MS = 20_000;
const HEX_COLOR_RE = /^#[0-9a-fA-F]{3,8}$/;
const ALLOWED_IMAGE_TYPES: Record<string, string> = {
  'image/webp': 'webp',
  'image/jpeg': 'jpg',
  'image/png': 'png',
};
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const VIP_JOINED_KEY = 'redd_vip_joined';

let cmsSchemaMissing = false;
let privatePricesAvailable = true;

export function sanitizeHexColor(value: string | null | undefined, fallback = '#e10f1a'): string {
  const trimmed = String(value ?? '').trim();
  return HEX_COLOR_RE.test(trimmed) ? trimmed : fallback;
}

export function isCmsSchemaMissing(): boolean {
  return cmsSchemaMissing;
}

function isMissingSchemaError(err: { code?: string; message?: string } | null | undefined): boolean {
  if (!err) return false;
  const code = err.code ?? '';
  if (code === '42P01' || code === 'PGRST205' || code === '42703' || code === 'PGRST204') {
    return true;
  }
  const msg = (err.message ?? '').toLowerCase();
  return (
    msg.includes('does not exist') ||
    msg.includes('could not find the table') ||
    msg.includes('could not find the') ||
    msg.includes('schema cache')
  );
}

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
    if (import.meta.env.DEV) {
      console.warn('No se pudo guardar en localStorage:', err);
    }
    throw new Error(
      'No hay espacio suficiente en el navegador local. Usa imágenes más ligeras o conecta Supabase.',
    );
  }
}

function normalizeSpecValues(raw: unknown): Record<string, string> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (v != null && String(v).trim() !== '') {
      out[k] = String(v).trim();
    }
  }
  return out;
}

function normalizeSeed(p: Partial<CatalogProduct> & { code: string; name: string; cat: string }, index: number): CatalogProduct {
  const imagePath = p.imagePath || withBase(`/img/${p.code}.webp`);
  const thumbPath = p.thumbPath || withBase(`/img/${p.code}-s.webp`);
  const tags = Array.isArray(p.tags) ? p.tags.filter(Boolean) : [];
  if (p.isNew && !tags.includes('nuevo')) tags.push('nuevo');
  return {
    id: p.id || p.code,
    code: p.code,
    name: p.name,
    desc: p.desc ?? '',
    specs: Array.isArray(p.specs) ? p.specs : [],
    cat: p.cat || 'cargadores',
    pcs: p.pcs ?? null,
    priceUsd: p.priceUsd ?? null,
    showPricePublic: Boolean(p.showPricePublic),
    imagePath,
    thumbPath,
    imageUrl: p.imageUrl || imagePath,
    thumbUrl: p.thumbUrl || thumbPath,
    inStock: p.inStock !== false,
    isNew: Boolean(p.isNew) || tags.includes('nuevo'),
    featured: Boolean(p.featured),
    sortOrder: typeof p.sortOrder === 'number' ? p.sortOrder : index,
    active: p.active !== false,
    tags,
    specValues: normalizeSpecValues(p.specValues),
    w: p.w ?? 1000,
    h: p.h ?? 1000,
  };
}

function mapProductRow(row: ProductRow): CatalogProduct {
  const imagePath = row.image_path || withBase(`/img/${row.code}.webp`);
  const thumbPath = row.thumb_path || imagePath || withBase(`/img/${row.code}-s.webp`);
  const priceNum =
    row.price_usd == null || row.price_usd === '' ? null : Number(row.price_usd);
  const tags = Array.isArray(row.tags) ? row.tags.filter(Boolean) : [];
  if (row.is_new && !tags.includes('nuevo')) {
    tags.push('nuevo');
  }
  return {
    id: String(row.id),
    code: row.code,
    name: row.name,
    desc: row.description ?? '',
    specs: Array.isArray(row.specs) ? row.specs : [],
    cat: row.category ?? 'cargadores',
    pcs: row.pcs ?? null,
    priceUsd: priceNum != null && Number.isFinite(priceNum) ? priceNum : null,
    showPricePublic: Boolean(row.show_price_public),
    imagePath,
    thumbPath,
    imageUrl: resolveProductMediaUrl(imagePath),
    thumbUrl: resolveProductMediaUrl(thumbPath),
    inStock: row.in_stock !== false,
    isNew: Boolean(row.is_new) || tags.includes('nuevo'),
    featured: Boolean(row.featured),
    sortOrder: row.sort_order ?? 0,
    active: row.active !== false,
    tags,
    specValues: normalizeSpecValues(row.spec_values),
    w: 1000,
    h: 1000,
  };
}

function mapCategoryRow(row: CategoryRow): CategoryRecord {
  const coverImage = row.cover_image || '';
  return {
    id: String(row.id),
    slug: row.slug,
    label: row.label,
    labelEn: row.label_en || row.label,
    blurb: row.blurb || '',
    blurbEn: row.blurb_en || row.blurb || '',
    coverImage,
    coverUrl: coverImage ? resolveProductMediaUrl(coverImage) : '',
    specFields: Array.isArray(row.spec_fields) ? row.spec_fields : [],
    sortOrder: row.sort_order ?? 0,
    active: row.active !== false,
  };
}

function mapTagRow(row: TagRow): TagRecord {
  return {
    id: String(row.id),
    slug: row.slug,
    name: row.name,
    nameEn: row.name_en || row.name,
    bgColor: sanitizeHexColor(row.bg_color, '#e10f1a'),
    textColor: sanitizeHexColor(row.text_color, '#ffffff'),
    sortOrder: row.sort_order ?? 0,
    active: row.active !== false,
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

/* ───────── PRODUCTOS ───────── */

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
      if (import.meta.env.DEV) {
        console.error('Supabase products.select error:', error);
      }
      throw new Error('No se pudo cargar el catálogo.');
    }
    const rows = (data ?? []) as ProductRow[];
    if (rows.length === 0) {
      return seedFallback.map(normalizeSeed);
    }
    const mapped = rows.map(mapProductRow);

    if (includeInactive && privatePricesAvailable) {
      const { data: priceRows, error: priceErr } = await supabase
        .from('product_prices')
        .select('product_id, price_usd');
      if (priceErr) {
        if (isMissingSchemaError(priceErr)) {
          privatePricesAvailable = false;
        }
      } else if (Array.isArray(priceRows)) {
        const priceMap = new Map<string, number | null>();
        for (const r of priceRows as { product_id: number | string; price_usd: number | string | null }[]) {
          const val = r.price_usd == null || r.price_usd === '' ? null : Number(r.price_usd);
          priceMap.set(String(r.product_id), val != null && Number.isFinite(val) ? val : null);
        }
        for (const item of mapped) {
          if (priceMap.has(item.id)) {
            item.priceUsd = priceMap.get(item.id) ?? null;
          }
        }
      }
    }

    return mapped;
  }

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
  const cleanTags = Array.from(new Set((product.tags ?? []).map((t) => t.trim()).filter(Boolean)));
  const cleanSpecValues = normalizeSpecValues(product.specValues);
  const isNew = Boolean(product.isNew) || cleanTags.includes('nuevo');
  const desc =
    product.desc || `${cleanName}${cleanSpecs.length ? ' / ' + cleanSpecs.join(' / ') : ''}`;

  if (isSupabaseConfigured()) {
    const supabase = getSupabase();
    const showPublic = Boolean(product.showPricePublic);
    const effectivePrice = product.priceUsd ?? null;
    const basePayload = {
      code: cleanCode,
      name: cleanName,
      description: desc,
      specs: cleanSpecs,
      category: product.cat,
      pcs: product.pcs ?? null,
      price_usd: privatePricesAvailable && !showPublic ? null : effectivePrice,
      show_price_public: showPublic,
      image_path: product.imagePath,
      thumb_path: product.thumbPath || product.imagePath,
      in_stock: product.inStock !== false,
      is_new: isNew,
      featured: Boolean(product.featured),
      sort_order: typeof product.sortOrder === 'number' ? product.sortOrder : 0,
      active: product.active !== false,
    };

    const fullPayload = {
      ...basePayload,
      tags: cleanTags,
      spec_values: cleanSpecValues,
    };

    const numericId =
      product.id && /^\d+$/.test(product.id) ? Number(product.id) : null;

    const runSave = async (payload: Record<string, unknown>) =>
      numericId != null
        ? supabase.from('products').update(payload).eq('id', numericId).select('*').single()
        : supabase
            .from('products')
            .upsert(payload, { onConflict: 'code' })
            .select('*')
            .single();

    let res = await runSave(fullPayload);
    if (res.error && isMissingSchemaError(res.error)) {
      cmsSchemaMissing = true;
      res = await runSave(basePayload);
    }

    if (res.error || !res.data) {
      throw new Error('No se pudo guardar el producto en Supabase.');
    }
    const saved = mapProductRow(res.data as ProductRow);

    if (privatePricesAvailable && /^\d+$/.test(saved.id)) {
      const pid = Number(saved.id);
      if (effectivePrice == null) {
        const { error: delErr } = await supabase
          .from('product_prices')
          .delete()
          .eq('product_id', pid);
        if (delErr && isMissingSchemaError(delErr)) {
          privatePricesAvailable = false;
        }
      } else {
        const { error: upErr } = await supabase
          .from('product_prices')
          .upsert({ product_id: pid, price_usd: effectivePrice }, { onConflict: 'product_id' });
        if (upErr) {
          if (isMissingSchemaError(upErr)) {
            privatePricesAvailable = false;
            // Si 0003 aún no se aplicó, conservar precio en la columna clásica
            if (!showPublic) {
              await supabase.from('products').update({ price_usd: effectivePrice }).eq('id', pid);
            }
          }
        }
      }
    }

    saved.priceUsd = effectivePrice;
    return saved;
  }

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
      isNew,
      tags: cleanTags,
      specValues: cleanSpecValues,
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
  writeLocalJson(
    DEMO_PRODUCTS_KEY,
    current.filter((p) => p.id !== id && p.code !== id),
  );
}

export async function bulkUpdateProducts(
  targetProducts: CatalogProduct[],
  patch: {
    cat?: string;
    inStock?: boolean;
    active?: boolean;
    addTag?: string;
    removeTag?: string;
  },
  seedFallback: CatalogProduct[] = [],
): Promise<void> {
  for (const p of targetProducts) {
    const nextTags = new Set(p.tags ?? []);
    if (patch.addTag) nextTags.add(patch.addTag);
    if (patch.removeTag) nextTags.delete(patch.removeTag);
    await upsertProduct(
      {
        ...p,
        cat: patch.cat ?? p.cat,
        inStock: patch.inStock ?? p.inStock,
        active: patch.active ?? p.active,
        tags: Array.from(nextTags),
        isNew: nextTags.has('nuevo') || (patch.removeTag === 'nuevo' ? false : p.isNew),
      },
      seedFallback,
    );
  }
}

export async function importSeedProductsToSupabase(
  seed: CatalogProduct[],
): Promise<number> {
  if (!isSupabaseConfigured()) {
    writeLocalJson(DEMO_PRODUCTS_KEY, seed.map(normalizeSeed));
    return seed.length;
  }
  const supabase = getSupabase();
  const baseRows = seed.map((p, i) => ({
    code: p.code,
    name: p.name,
    description: p.desc || '',
    specs: p.specs ?? [],
    category: p.cat,
    pcs: p.pcs ?? null,
    show_price_public: Boolean(p.showPricePublic),
    image_path: `/img/${p.code}.webp`,
    thumb_path: `/img/${p.code}-s.webp`,
    in_stock: p.inStock !== false,
    is_new: Boolean(p.isNew),
    featured: Boolean(p.featured),
    sort_order: typeof p.sortOrder === 'number' ? p.sortOrder : i,
    active: p.active !== false,
  }));
  const { error } = await supabase.from('products').upsert(baseRows, { onConflict: 'code' });
  if (error) throw new Error(error.message);
  return baseRows.length;
}

/* ───────── CATEGORÍAS Y ESTÁNDARES ───────── */

export async function loadCategories(
  options: { includeInactive?: boolean } = {},
): Promise<CategoryRecord[]> {
  const { includeInactive = false } = options;

  if (isSupabaseConfigured()) {
    const supabase = getSupabase();
    let query = supabase
      .from('categories')
      .select('*')
      .order('sort_order', { ascending: true })
      .order('label', { ascending: true });
    if (!includeInactive) {
      query = query.eq('active', true);
    }
    const { data, error } = await query;
    if (error) {
      if (isMissingSchemaError(error)) {
        cmsSchemaMissing = true;
        const local = readLocalJson<CategoryRecord[] | null>(DEMO_CATEGORIES_KEY, null);
        const list = local && local.length > 0 ? local : DEFAULT_CATEGORIES;
        return includeInactive ? list : list.filter((c) => c.active);
      }
      throw new Error(error.message);
    }
    const rows = (data ?? []) as CategoryRow[];
    if (rows.length === 0) {
      return includeInactive ? DEFAULT_CATEGORIES : DEFAULT_CATEGORIES.filter((c) => c.active);
    }
    return rows.map(mapCategoryRow);
  }

  const stored = readLocalJson<CategoryRecord[] | null>(DEMO_CATEGORIES_KEY, null);
  const list =
    stored && Array.isArray(stored) && stored.length > 0
      ? stored
      : DEFAULT_CATEGORIES.map((c) => ({ ...c }));
  const filtered = includeInactive ? list : list.filter((c) => c.active);
  filtered.sort((a, b) => a.sortOrder - b.sortOrder || a.label.localeCompare(b.label));
  return filtered.map((c) => ({
    ...c,
    coverUrl: c.coverUrl || (c.coverImage ? resolveProductMediaUrl(c.coverImage) : ''),
  }));
}

export async function upsertCategory(
  cat: Omit<CategoryRecord, 'id'> & { id?: string },
): Promise<CategoryRecord> {
  const cleanSlug = slugify(cat.slug || cat.label);
  if (!cleanSlug) throw new Error('Ingresa un nombre o slug válido para la categoría.');

  const cleanSpecFields: SpecFieldDef[] = (cat.specFields ?? [])
    .filter((f) => f && f.label.trim())
    .map((f) => ({
      key: slugify(f.key || f.label) || 'campo',
      label: f.label.trim(),
      labelEn: f.labelEn?.trim() || f.label.trim(),
      placeholder: f.placeholder?.trim() || '',
      options: (f.options ?? []).map((o) => o.trim()).filter(Boolean),
    }));

  if (isSupabaseConfigured() && !cmsSchemaMissing) {
    const supabase = getSupabase();
    const payload = {
      slug: cleanSlug,
      label: cat.label.trim(),
      label_en: cat.labelEn?.trim() || cat.label.trim(),
      blurb: cat.blurb?.trim() || '',
      blurb_en: cat.blurbEn?.trim() || cat.blurb?.trim() || '',
      cover_image: cat.coverImage?.trim() || '',
      spec_fields: cleanSpecFields,
      sort_order: typeof cat.sortOrder === 'number' ? cat.sortOrder : 0,
      active: cat.active !== false,
    };

    const numericId = cat.id && /^\d+$/.test(cat.id) ? Number(cat.id) : null;
    const { data, error } =
      numericId != null
        ? await supabase.from('categories').update(payload).eq('id', numericId).select('*').single()
        : await supabase
            .from('categories')
            .upsert(payload, { onConflict: 'slug' })
            .select('*')
            .single();

    if (error) {
      if (isMissingSchemaError(error)) {
        cmsSchemaMissing = true;
      } else {
        throw new Error(error.message);
      }
    } else if (data) {
      return mapCategoryRow(data as CategoryRow);
    }
  }

  const stored = readLocalJson<CategoryRecord[] | null>(DEMO_CATEGORIES_KEY, null);
  const current =
    stored && Array.isArray(stored) && stored.length > 0
      ? stored
      : DEFAULT_CATEGORIES.map((c) => ({ ...c }));
  const id = cat.id || `cat-${cleanSlug}-${Date.now()}`;
  const saved: CategoryRecord = {
    id,
    slug: cleanSlug,
    label: cat.label.trim(),
    labelEn: cat.labelEn?.trim() || cat.label.trim(),
    blurb: cat.blurb?.trim() || '',
    blurbEn: cat.blurbEn?.trim() || cat.blurb?.trim() || '',
    coverImage: cat.coverImage?.trim() || '',
    coverUrl: cat.coverUrl || cat.coverImage || '',
    specFields: cleanSpecFields,
    sortOrder: typeof cat.sortOrder === 'number' ? cat.sortOrder : current.length,
    active: cat.active !== false,
  };
  const idx = current.findIndex((c) => c.id === cat.id || c.slug === cleanSlug);
  if (idx >= 0) current[idx] = saved;
  else current.push(saved);
  writeLocalJson(DEMO_CATEGORIES_KEY, current);
  return saved;
}

export async function removeCategory(id: string): Promise<void> {
  if (isSupabaseConfigured() && !cmsSchemaMissing) {
    const supabase = getSupabase();
    const target = /^\d+$/.test(id) ? { col: 'id', val: Number(id) } : { col: 'slug', val: id };
    const { error } = await supabase.from('categories').delete().eq(target.col, target.val);
    if (error) {
      if (isMissingSchemaError(error)) cmsSchemaMissing = true;
      else throw new Error(error.message);
    } else {
      return;
    }
  }
  const stored = readLocalJson<CategoryRecord[] | null>(DEMO_CATEGORIES_KEY, null);
  const current = stored && stored.length > 0 ? stored : DEFAULT_CATEGORIES.map((c) => ({ ...c }));
  writeLocalJson(
    DEMO_CATEGORIES_KEY,
    current.filter((c) => c.id !== id && c.slug !== id),
  );
}

/* ───────── ETIQUETAS (TAGS) ───────── */

export async function loadTags(
  options: { includeInactive?: boolean } = {},
): Promise<TagRecord[]> {
  const { includeInactive = false } = options;

  if (isSupabaseConfigured()) {
    const supabase = getSupabase();
    let query = supabase
      .from('tags')
      .select('*')
      .order('sort_order', { ascending: true })
      .order('name', { ascending: true });
    if (!includeInactive) query = query.eq('active', true);
    const { data, error } = await query;
    if (error) {
      if (isMissingSchemaError(error)) {
        cmsSchemaMissing = true;
        const local = readLocalJson<TagRecord[] | null>(DEMO_TAGS_KEY, null);
        const list = local && local.length > 0 ? local : DEFAULT_TAGS;
        return includeInactive ? list : list.filter((t) => t.active);
      }
      throw new Error(error.message);
    }
    const rows = (data ?? []) as TagRow[];
    if (rows.length === 0) {
      return includeInactive ? DEFAULT_TAGS : DEFAULT_TAGS.filter((t) => t.active);
    }
    return rows.map(mapTagRow);
  }

  const stored = readLocalJson<TagRecord[] | null>(DEMO_TAGS_KEY, null);
  const list = stored && stored.length > 0 ? stored : DEFAULT_TAGS.map((t) => ({ ...t }));
  const filtered = includeInactive ? list : list.filter((t) => t.active);
  filtered.sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));
  return filtered;
}

export async function upsertTag(
  tag: Omit<TagRecord, 'id'> & { id?: string },
): Promise<TagRecord> {
  const cleanSlug = slugify(tag.slug || tag.name);
  if (!cleanSlug) throw new Error('Ingresa un nombre válido para la etiqueta.');

  const cleanBg = sanitizeHexColor(tag.bgColor, '#e10f1a');
  const cleanText = sanitizeHexColor(tag.textColor, '#ffffff');

  if (isSupabaseConfigured() && !cmsSchemaMissing) {
    const supabase = getSupabase();
    const payload = {
      slug: cleanSlug,
      name: tag.name.trim(),
      name_en: tag.nameEn?.trim() || tag.name.trim(),
      bg_color: cleanBg,
      text_color: cleanText,
      sort_order: typeof tag.sortOrder === 'number' ? tag.sortOrder : 0,
      active: tag.active !== false,
    };
    const numericId = tag.id && /^\d+$/.test(tag.id) ? Number(tag.id) : null;
    const { data, error } =
      numericId != null
        ? await supabase.from('tags').update(payload).eq('id', numericId).select('*').single()
        : await supabase.from('tags').upsert(payload, { onConflict: 'slug' }).select('*').single();

    if (error) {
      if (isMissingSchemaError(error)) cmsSchemaMissing = true;
      else throw new Error(error.message);
    } else if (data) {
      return mapTagRow(data as TagRow);
    }
  }

  const stored = readLocalJson<TagRecord[] | null>(DEMO_TAGS_KEY, null);
  const current = stored && stored.length > 0 ? stored : DEFAULT_TAGS.map((t) => ({ ...t }));
  const saved: TagRecord = {
    id: tag.id || `tag-${cleanSlug}-${Date.now()}`,
    slug: cleanSlug,
    name: tag.name.trim(),
    nameEn: tag.nameEn?.trim() || tag.name.trim(),
    bgColor: cleanBg,
    textColor: cleanText,
    sortOrder: typeof tag.sortOrder === 'number' ? tag.sortOrder : current.length,
    active: tag.active !== false,
  };
  const idx = current.findIndex((t) => t.id === tag.id || t.slug === cleanSlug);
  if (idx >= 0) current[idx] = saved;
  else current.push(saved);
  writeLocalJson(DEMO_TAGS_KEY, current);
  return saved;
}

export async function removeTag(id: string): Promise<void> {
  if (isSupabaseConfigured() && !cmsSchemaMissing) {
    const supabase = getSupabase();
    const target = /^\d+$/.test(id) ? { col: 'id', val: Number(id) } : { col: 'slug', val: id };
    const { error } = await supabase.from('tags').delete().eq(target.col, target.val);
    if (error) {
      if (isMissingSchemaError(error)) cmsSchemaMissing = true;
      else throw new Error(error.message);
    } else {
      return;
    }
  }
  const stored = readLocalJson<TagRecord[] | null>(DEMO_TAGS_KEY, null);
  const current = stored && stored.length > 0 ? stored : DEFAULT_TAGS.map((t) => ({ ...t }));
  writeLocalJson(
    DEMO_TAGS_KEY,
    current.filter((t) => t.id !== id && t.slug !== id),
  );
}

/* ───────── AJUSTES Y DISEÑO DE TIENDA ───────── */

export async function loadSiteSettings(): Promise<SiteSettingsRecord> {
  if (isSupabaseConfigured()) {
    const supabase = getSupabase();
    const { data, error } = await supabase
      .from('site_settings')
      .select('*')
      .eq('key', 'default')
      .maybeSingle();
    if (error) {
      if (isMissingSchemaError(error)) cmsSchemaMissing = true;
      const local = readLocalJson<SiteSettingsRecord | null>(DEMO_SETTINGS_KEY, null);
      return local ?? { ...DEFAULT_SITE_SETTINGS };
    }
    if (!data) return { ...DEFAULT_SITE_SETTINGS };
    const row = data as SiteSettingsRow;
    if (!('card_layout' in row)) {
      cmsSchemaMissing = true;
    }
    const localFallback = readLocalJson<SiteSettingsRecord | null>(DEMO_SETTINGS_KEY, null);
    return {
      key: 'default',
      whatsappNumber: row.whatsapp_number || DEFAULT_SITE_SETTINGS.whatsappNumber,
      currency: row.currency || 'USD',
      cardLayout: normalizeLayout(
        row.card_layout ?? localFallback?.cardLayout,
        DEFAULT_CARD_LAYOUT,
      ),
      homeSections: normalizeLayout(
        row.home_sections ?? localFallback?.homeSections,
        DEFAULT_HOME_SECTIONS,
      ),
      storeConfig: {
        ...DEFAULT_STORE_CONFIG,
        ...(localFallback?.storeConfig ?? {}),
        ...(row.store_config ?? {}),
      },
    };
  }

  const stored = readLocalJson<SiteSettingsRecord | null>(DEMO_SETTINGS_KEY, null);
  if (!stored) return { ...DEFAULT_SITE_SETTINGS };
  return {
    key: 'default',
    whatsappNumber: stored.whatsappNumber || DEFAULT_SITE_SETTINGS.whatsappNumber,
    currency: stored.currency || 'USD',
    cardLayout: normalizeLayout(stored.cardLayout, DEFAULT_CARD_LAYOUT),
    homeSections: normalizeLayout(stored.homeSections, DEFAULT_HOME_SECTIONS),
    storeConfig: { ...DEFAULT_STORE_CONFIG, ...(stored.storeConfig ?? {}) },
  };
}

export async function saveSiteSettings(
  settings: SiteSettingsRecord,
): Promise<SiteSettingsRecord> {
  const clean: SiteSettingsRecord = {
    key: 'default',
    whatsappNumber: digitsOnly(settings.whatsappNumber) || DEFAULT_SITE_SETTINGS.whatsappNumber,
    currency: settings.currency || 'USD',
    cardLayout: normalizeLayout(settings.cardLayout, DEFAULT_CARD_LAYOUT),
    homeSections: normalizeLayout(settings.homeSections, DEFAULT_HOME_SECTIONS),
    storeConfig: {
      gridCols: settings.storeConfig.gridCols === 4 ? 4 : 3,
      showPcs: settings.storeConfig.showPcs !== false,
      imageFit: settings.storeConfig.imageFit === 'cover' ? 'cover' : 'contain',
      quoteTextEs: settings.storeConfig.quoteTextEs?.trim() || 'Cotizar',
      quoteTextEn: settings.storeConfig.quoteTextEn?.trim() || 'Quote',
    },
  };

  if (isSupabaseConfigured()) {
    const supabase = getSupabase();
    const { error } = await supabase.from('site_settings').upsert(
      {
        key: 'default',
        whatsapp_number: clean.whatsappNumber,
        currency: clean.currency,
        card_layout: clean.cardLayout,
        home_sections: clean.homeSections,
        store_config: clean.storeConfig,
      },
      { onConflict: 'key' },
    );
    if (error) {
      if (isMissingSchemaError(error)) {
        cmsSchemaMissing = true;
        // Guardar al menos el WhatsApp en la tabla base y el resto local.
        await supabase.from('site_settings').upsert(
          { key: 'default', whatsapp_number: clean.whatsappNumber, currency: clean.currency },
          { onConflict: 'key' },
        );
        writeLocalJson(DEMO_SETTINGS_KEY, clean);
        return clean;
      }
      throw new Error(error.message);
    }
    writeLocalJson(DEMO_SETTINGS_KEY, clean);
    return clean;
  }

  writeLocalJson(DEMO_SETTINGS_KEY, clean);
  return clean;
}

/* ───────── SUBIDA DE IMÁGENES ───────── */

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

async function verifyImageDecodable(file: File): Promise<void> {
  const bitmapUrl = URL.createObjectURL(file);
  try {
    await new Promise<void>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve();
      el.onerror = () => reject(new Error('El archivo no es una imagen válida.'));
      el.src = bitmapUrl;
    });
  } finally {
    URL.revokeObjectURL(bitmapUrl);
  }
}

export async function uploadProductImage(
  code: string,
  file: File,
  folder: 'products' | 'categories' = 'products',
): Promise<{ path: string; url: string }> {
  const safeExt = ALLOWED_IMAGE_TYPES[file.type];
  if (!safeExt) {
    throw new Error('Solo se permiten imágenes WEBP, JPG o PNG.');
  }
  if (file.size <= 0 || file.size > MAX_IMAGE_BYTES) {
    throw new Error('La imagen debe pesar máximo 5 MB.');
  }
  await verifyImageDecodable(file);

  const safeCode = (code || 'item').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '-').slice(0, 40);
  if (isSupabaseConfigured()) {
    const key = `${folder}/${safeCode}-${Date.now()}.${safeExt}`;
    return uploadProductMedia(key, file, file.type);
  }
  const dataUrl = await resizeImageToDataUrl(file, 720, 0.8);
  return { path: dataUrl, url: dataUrl };
}

/* ───────── LEADS / LISTA VIP ───────── */

export async function submitLead(input: CreateLeadInput): Promise<LeadRecord> {
  const name = input.name.trim().slice(0, 120);
  const whatsapp = normalizeWhatsapp(input.whatsapp).slice(0, 30);
  if (name.length < 2) {
    throw new Error('Escribe tu nombre para registrarte.');
  }
  if (digitsOnly(whatsapp).length < 7) {
    throw new Error('Ingresa un número de WhatsApp válido.');
  }
  const email = (input.email?.trim() || '').slice(0, 160);
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('Ingresa un correo electrónico válido.');
  }
  const businessName = input.businessName?.trim().slice(0, 120) || null;
  const city = input.city?.trim().slice(0, 120) || null;
  const productCode = input.productCode?.trim().slice(0, 60) || null;
  const notes = input.notes?.trim().slice(0, 500) || null;
  const interests = input.interests.length > 0 ? input.interests.slice(0, 10) : ['Todo'];
  const createdAt = new Date().toISOString();

  try {
    const lastSent = Number(sessionStorage.getItem(LEAD_COOLDOWN_KEY) || 0);
    if (lastSent > 0 && Date.now() - lastSent < LEAD_COOLDOWN_MS) {
      throw new Error('Ya recibimos tu registro hace un momento. Espera unos segundos.');
    }
  } catch (err) {
    if (err instanceof Error && err.message.includes('Ya recibimos')) throw err;
  }

  if (isSupabaseConfigured()) {
    const supabase = getSupabase();
    const { error } = await supabase.from('leads').insert({
      name,
      whatsapp,
      email: email || null,
      business_name: businessName,
      city,
      interests,
      source: input.source,
      product_code: productCode,
      notes,
      status: 'nuevo',
    });
    if (error) {
      const msg = error.message || '';
      if (
        msg.includes('Ya recibimos tu registro') ||
        msg.includes('Demasiadas solicitudes')
      ) {
        throw new Error(msg);
      }
      throw new Error('No se pudo guardar tu registro. Intenta nuevamente.');
    }
    try {
      sessionStorage.setItem(LEAD_COOLDOWN_KEY, String(Date.now()));
      localStorage.setItem(VIP_JOINED_KEY, '1');
    } catch {
      // ignore
    }
    return {
      id: `submitted-${Date.now()}`,
      name,
      whatsapp,
      email: email || null,
      businessName,
      city,
      interests,
      source: input.source,
      productCode,
      notes,
      status: 'nuevo',
      createdAt,
    };
  }

  const record: LeadRecord = {
    id: `lead-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name,
    whatsapp,
    email: email || null,
    businessName,
    city,
    interests,
    source: input.source,
    productCode,
    notes,
    status: 'nuevo',
    createdAt,
  };
  const leads = readLocalJson<LeadRecord[]>(DEMO_LEADS_KEY, []);
  leads.unshift(record);
  writeLocalJson(DEMO_LEADS_KEY, leads);
  try {
    sessionStorage.setItem(LEAD_COOLDOWN_KEY, String(Date.now()));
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

/* ───────── CSV EXPORTS ───────── */

function escapeCsvCell(value: unknown): string {
  let s = value == null ? '' : String(value);
  // Neutralizar inyección de fórmulas en Excel / Google Sheets
  if (/^[=+\-@\t\r]/.test(s)) {
    s = "'" + s;
  }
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

export function buildProductsCsv(
  products: CatalogProduct[],
  categories: CategoryRecord[],
): string {
  const catMap = new Map(categories.map((c) => [c.slug, c.label]));
  const header = [
    'Código',
    'Nombre',
    'Categoría',
    'PCS',
    'Precio USD',
    'Precio público',
    'En stock',
    'Visible',
    'Etiquetas',
    'Especificaciones',
    'Estándar',
  ];
  const rows = products.map((p) => {
    const specPairs = Object.entries(p.specValues ?? {})
      .map(([k, v]) => `${k}: ${v}`)
      .join(' | ');
    return [
      p.code,
      p.name,
      catMap.get(p.cat) ?? p.cat,
      p.pcs ?? '',
      p.priceUsd ?? '',
      p.showPricePublic ? 'Sí' : 'No',
      p.inStock ? 'Sí' : 'No',
      p.active ? 'Sí' : 'No',
      (p.tags ?? []).join(' / '),
      (p.specs ?? []).join(' / '),
      specPairs,
    ]
      .map(escapeCsvCell)
      .join(',');
  });
  return '\uFEFF' + [header.map(escapeCsvCell).join(','), ...rows].join('\r\n');
}

export function resetDemoStore(): void {
  localStorage.removeItem(DEMO_PRODUCTS_KEY);
  localStorage.removeItem(DEMO_LEADS_KEY);
  localStorage.removeItem(DEMO_CATEGORIES_KEY);
  localStorage.removeItem(DEMO_TAGS_KEY);
  localStorage.removeItem(DEMO_SETTINGS_KEY);
  localStorage.removeItem(VIP_JOINED_KEY);
}
