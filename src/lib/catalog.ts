import products from '../data/products.json';
import { parseDesc, categorize, type Product } from './format';
import { withBase } from './url';

// El Excel no trae descripción para este modelo; la caja dice "140W PD Type-C".
const OVERRIDES: Record<string, string> = {
  'RD-6142PD': 'Cargador PD / 140W / Tipo C',
};

export const list = (products as Product[])
  .map((p) => ({ ...p, cat: categorize(OVERRIDES[p.code] ?? p.desc) }))
  .filter((p) => p.cat !== 'otros')
  .map((p) => {
    const { name, specs } = parseDesc(OVERRIDES[p.code] ?? p.desc);
    return { ...p, name, specs };
  });

export type Item = (typeof list)[number];

export const HEX = '100,45 75,88 25,88 0,45 25,2 75,2';
export const generalMsg = 'Hola REDD, quiero cotizar productos del catálogo.';

export const SECTIONS = [
  {
    id: 'cargadores',
    label: 'Cargadores',
    blurb: 'Turbo, PD, de pared y de auto.',
    cover: 'RD-6146C',
  },
  {
    id: 'cables',
    label: 'Cables',
    blurb: 'Tipo C, Lightning, V8 y reforzados.',
    cover: 'RD-2087C',
  },
  {
    id: 'audifonos',
    label: 'Audífonos',
    blurb: 'Vincha, inalámbricos y de cuello.',
    cover: 'RD-3055BT',
  },
] as const;

export const byCat = (id: string) => list.filter((p) => p.cat === id);

export const toSeedCatalog = (items: Item[] = list) =>
  items.map((p, idx) => ({
    id: p.code,
    code: p.code,
    name: p.name,
    desc: p.desc,
    specs: p.specs,
    cat: p.cat,
    pcs: p.pcs,
    priceUsd: null,
    showPricePublic: false,
    imagePath: withBase(`/img/${p.code}.webp`),
    thumbPath: withBase(`/img/${p.code}-s.webp`),
    imageUrl: withBase(`/img/${p.code}.webp`),
    thumbUrl: withBase(`/img/${p.code}-s.webp`),
    inStock: true,
    isNew: false,
    featured: false,
    sortOrder: idx,
    active: true,
    tags: [] as string[],
    specValues: {} as Record<string, string>,
    w: p.w,
    h: p.h,
  }));
