import { withBase } from './url';

export interface SpecFieldDef {
  key: string;
  label: string;
  labelEn?: string;
  placeholder?: string;
  options?: string[];
}

export interface CategoryRecord {
  id: string;
  slug: string;
  label: string;
  labelEn: string;
  blurb: string;
  blurbEn: string;
  coverImage: string;
  coverUrl?: string;
  specFields: SpecFieldDef[];
  sortOrder: number;
  active: boolean;
}

export interface TagRecord {
  id: string;
  slug: string;
  name: string;
  nameEn: string;
  bgColor: string;
  textColor: string;
  sortOrder: number;
  active: boolean;
}

export type CardBlockId = 'tags' | 'code' | 'name' | 'specs' | 'price' | 'quote';
export type HomeSectionId = 'hero' | 'categories' | 'vip' | 'closing';

export interface LayoutBlock<T extends string> {
  id: T;
  visible: boolean;
}

export interface StoreConfig {
  gridCols: 3 | 4;
  showPcs: boolean;
  imageFit: 'contain' | 'cover';
  quoteTextEs: string;
  quoteTextEn: string;
}

export interface SiteSettingsRecord {
  key: string;
  whatsappNumber: string;
  currency: string;
  cardLayout: LayoutBlock<CardBlockId>[];
  homeSections: LayoutBlock<HomeSectionId>[];
  storeConfig: StoreConfig;
}

export const CARD_BLOCK_LABEL: Record<CardBlockId, string> = {
  tags: 'Etiquetas (badges)',
  code: 'Código del modelo',
  name: 'Título / Nombre',
  specs: 'Especificaciones y estándar',
  price: 'Precio USD (si es público)',
  quote: 'Botón Cotizar (WhatsApp)',
};

export const HOME_SECTION_LABEL: Record<HomeSectionId, string> = {
  hero: 'Banner principal (Hero)',
  categories: 'Cuadrícula de categorías',
  vip: 'Acceso anticipado / Lista VIP',
  closing: 'Cierre / Contáctanos',
};

export const STATIC_CATEGORY_SLUGS = new Set(['cargadores', 'cables', 'audifonos']);

export function categoryHref(slug: string): string {
  const clean = slug.trim().toLowerCase();
  if (STATIC_CATEGORY_SLUGS.has(clean)) {
    return withBase(`/${clean}/`);
  }
  return withBase(`/catalogo/?cat=${encodeURIComponent(clean)}`);
}

export function slugify(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export const DEFAULT_CATEGORIES: CategoryRecord[] = [
  {
    id: 'default-cargadores',
    slug: 'cargadores',
    label: 'Cargadores',
    labelEn: 'Chargers',
    blurb: 'Turbo, PD, de pared y de auto.',
    blurbEn: 'Turbo, PD, wall and car chargers.',
    coverImage: '/img/RD-6146C.webp',
    coverUrl: withBase('/img/RD-6146C.webp'),
    specFields: [
      {
        key: 'conector',
        label: 'Tipo de conector',
        labelEn: 'Connector type',
        placeholder: 'Ej. Tipo C',
        options: ['Tipo C', 'V8', 'Lightning', 'USB-A', 'Tipo C + USB-A'],
      },
      {
        key: 'potencia',
        label: 'Potencia (Watts)',
        labelEn: 'Power (Watts)',
        placeholder: 'Ej. 65W',
        options: ['20W', '33W', '45W', '65W', '85W', '100W', '140W'],
      },
      {
        key: 'tecnologia',
        label: 'Tecnología',
        labelEn: 'Technology',
        placeholder: 'Ej. PD / GaN',
        options: ['Turbo', 'PD', 'QC 3.0', 'GaN', 'Auto (12V/24V)'],
      },
      {
        key: 'cable',
        label: 'Incluye cable',
        labelEn: 'Includes cable',
        placeholder: 'Ej. Cable Tipo C 1.2m',
        options: ['Sí · Tipo C', 'Sí · V8', 'Sí · Lightning', 'No (solo cubo)'],
      },
    ],
    sortOrder: 0,
    active: true,
  },
  {
    id: 'default-cables',
    slug: 'cables',
    label: 'Cables',
    labelEn: 'Cables',
    blurb: 'Tipo C, Lightning, V8 y reforzados.',
    blurbEn: 'Type-C, Lightning, V8 and reinforced.',
    coverImage: '/img/RD-2087C.webp',
    coverUrl: withBase('/img/RD-2087C.webp'),
    specFields: [
      {
        key: 'conector',
        label: 'Tipo de conector',
        labelEn: 'Connector type',
        placeholder: 'Ej. USB-A a Tipo C',
        options: ['Tipo C', 'Tipo C a Tipo C', 'V8', 'Lightning', 'Tipo C a Lightning'],
      },
      {
        key: 'longitud',
        label: 'Longitud',
        labelEn: 'Length',
        placeholder: 'Ej. 1.2m',
        options: ['1m', '1.2m', '1.5m', '2m', '3m'],
      },
      {
        key: 'potencia',
        label: 'Amperaje / Watts',
        labelEn: 'Current / Watts',
        placeholder: 'Ej. 6A / 65W',
        options: ['2.4A', '3A', '5A', '6A', '60W', '100W'],
      },
      {
        key: 'material',
        label: 'Material',
        labelEn: 'Material',
        placeholder: 'Ej. Trenzado reforzado',
        options: ['Trenzado', 'Silicona', 'PVC reforzado', 'Nylon'],
      },
    ],
    sortOrder: 1,
    active: true,
  },
  {
    id: 'default-audifonos',
    slug: 'audifonos',
    label: 'Audífonos',
    labelEn: 'Headphones',
    blurb: 'Vincha, inalámbricos y de cuello.',
    blurbEn: 'Over-ear, wireless and neckband.',
    coverImage: '/img/RD-3055BT.webp',
    coverUrl: withBase('/img/RD-3055BT.webp'),
    specFields: [
      {
        key: 'formato',
        label: 'Formato',
        labelEn: 'Form factor',
        placeholder: 'Ej. Vincha',
        options: ['Vincha', 'Cuellera', 'In-ear', 'TWS'],
      },
      {
        key: 'bateria',
        label: 'Batería / Autonomía',
        labelEn: 'Battery life',
        placeholder: 'Ej. 70 horas',
        options: ['20 horas', '40 horas', '60 horas', '70 horas', '80 horas'],
      },
      {
        key: 'conectividad',
        label: 'Conectividad',
        labelEn: 'Connectivity',
        placeholder: 'Ej. Bluetooth 5.3',
        options: ['Bluetooth', 'Bluetooth + FM', 'Cable 3.5mm', 'Tipo C'],
      },
      {
        key: 'extras',
        label: 'Extras',
        labelEn: 'Extras',
        placeholder: 'Ej. ANC, ENC, IPX6',
        options: ['ANC', 'ENC', 'IPX6', 'Micrófono HD', 'Tarjeta TF'],
      },
    ],
    sortOrder: 2,
    active: true,
  },
];

export const DEFAULT_TAGS: TagRecord[] = [
  {
    id: 'default-nuevo',
    slug: 'nuevo',
    name: 'NUEVO',
    nameEn: 'NEW',
    bgColor: '#e10f1a',
    textColor: '#ffffff',
    sortOrder: 0,
    active: true,
  },
  {
    id: 'default-top-ventas',
    slug: 'top-ventas',
    name: 'TOP VENTAS',
    nameEn: 'BEST SELLER',
    bgColor: '#121214',
    textColor: '#ffffff',
    sortOrder: 1,
    active: true,
  },
  {
    id: 'default-oferta',
    slug: 'oferta',
    name: 'OFERTA',
    nameEn: 'SALE',
    bgColor: '#0b6b3a',
    textColor: '#ffffff',
    sortOrder: 2,
    active: true,
  },
  {
    id: 'default-carga-rapida',
    slug: 'carga-rapida',
    name: 'CARGA RÁPIDA',
    nameEn: 'FAST CHARGE',
    bgColor: '#fdeced',
    textColor: '#b30b14',
    sortOrder: 3,
    active: true,
  },
];

export const DEFAULT_CARD_LAYOUT: LayoutBlock<CardBlockId>[] = [
  { id: 'tags', visible: true },
  { id: 'code', visible: true },
  { id: 'name', visible: true },
  { id: 'specs', visible: true },
  { id: 'price', visible: true },
  { id: 'quote', visible: true },
];

export const DEFAULT_HOME_SECTIONS: LayoutBlock<HomeSectionId>[] = [
  { id: 'hero', visible: true },
  { id: 'categories', visible: true },
  { id: 'vip', visible: true },
  { id: 'closing', visible: true },
];

export const DEFAULT_STORE_CONFIG: StoreConfig = {
  gridCols: 3,
  showPcs: true,
  imageFit: 'contain',
  quoteTextEs: 'Cotizar',
  quoteTextEn: 'Quote',
};

export const DEFAULT_SITE_SETTINGS: SiteSettingsRecord = {
  key: 'default',
  whatsappNumber: '8619550553332',
  currency: 'USD',
  cardLayout: DEFAULT_CARD_LAYOUT.map((b) => ({ ...b })),
  homeSections: DEFAULT_HOME_SECTIONS.map((s) => ({ ...s })),
  storeConfig: { ...DEFAULT_STORE_CONFIG },
};

export function normalizeLayout<T extends string>(
  raw: unknown,
  defaults: LayoutBlock<T>[],
): LayoutBlock<T>[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    return defaults.map((d) => ({ ...d }));
  }
  const allowed = new Set(defaults.map((d) => d.id));
  const seen = new Set<string>();
  const result: LayoutBlock<T>[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as { id?: unknown; visible?: unknown };
    const id = String(obj.id || '') as T;
    if (!allowed.has(id) || seen.has(id)) continue;
    seen.add(id);
    result.push({ id, visible: obj.visible !== false });
  }
  for (const d of defaults) {
    if (!seen.has(d.id)) result.push({ ...d });
  }
  return result;
}
