export type Product = {
  code: string;
  desc: string;
  pcs: number | null;
  cat: 'cargadores' | 'cables' | 'audifonos' | 'otros';
  page: number;
  w: number;
  h: number;
};

const ACRONYMS = new Set(['USB', 'PD', 'BT', 'FM', 'ANC', 'ENC', 'TF', 'MSD', 'HDTV', 'VGA', 'V8', 'C', 'S8', 'LED']);
const FIXES: [RegExp, string][] = [
  [/\bAUDIFONO\b/g, 'AUDÍFONO'],
  [/\bCHUPON\b/g, 'CHUPÓN'],
  [/\bSALIDAD\b/g, 'SALIDA'],
  [/\bTIPOC\b/g, 'TIPO C'],
  [/\bMTS\b/g, 'M'],
  [/\bMTRS\b/g, 'M'],
  [/\bIPHONE\b/g, 'iPhone'],
  [/\bCARGA\s+RAPIDA\b/g, 'CARGA RÁPIDA'],
];

function smartCase(s: string) {
  let t = s;
  for (const [re, to] of FIXES) t = t.replace(re, to);
  t = t
    .split(/(\s+|,)/)
    .map((w) => {
      if (!w.trim() || w === ',') return w;
      const bare = w.replace(/[^A-Za-z0-9]/g, '');
      if (ACRONYMS.has(bare.toUpperCase())) return w.toUpperCase();
      if (w === 'iPhone') return w;
      if (/\d/.test(w)) return w.replace(/M$/, 'm').replace(/MM$/, 'mm');
      return w.toLowerCase();
    })
    .join('')
    .replace(/[\s,.]+$/, '');
  return t.charAt(0).toUpperCase() + t.slice(1);
}

export function categorize(desc: string): Product['cat'] {
  const d = (desc || '').toUpperCase();
  if (/AUDIFONO|CUELLERA/.test(d)) return 'audifonos';
  if (/CARGADOR|DADO|CIGARRERA|MODULADOR/.test(d)) return 'cargadores';
  if (/CABLE/.test(d)) return 'cables';
  return 'otros';
}

/** "AUDIFONO VINCHA / 70 HORAS / BT, FM" → { name, specs } */
export function parseDesc(desc: string) {
  const raw = desc
    .split('/')
    .map((p) => p.replace(/\s+/g, ' ').trim())
    .filter(Boolean);
  // El catálogo parte frases con "/" a mitad de oración ("CIGARRERA CON / DOBLE SALIDA"): las unimos.
  const parts: string[] = [];
  for (const seg of raw) {
    const prev = parts[parts.length - 1];
    if (prev && /\b(CON|DE|EN|Y|A|PARA|DOBLE|TRIPLE)$/i.test(prev)) parts[parts.length - 1] = `${prev} ${seg}`;
    else parts.push(seg);
  }
  if (!parts.length) return { name: '', specs: [] as string[] };
  return { name: smartCase(parts[0]), specs: parts.slice(1).map(smartCase) };
}

export const CAT_LABEL: Record<string, string> = {
  cargadores: 'Cargadores',
  cables: 'Cables',
  audifonos: 'Audífonos',
  otros: 'Otros',
};
