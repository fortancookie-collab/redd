import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';

const ROOT = process.cwd();
const PRODUCTS_PATH = path.join(ROOT, 'src', 'data', 'products.json');
const IMG_DIR = path.join(ROOT, 'public', 'img');
const BUCKET = 'product-images';

function loadEnvFile() {
  const candidates = [path.join(ROOT, '.env.local'), path.join(ROOT, '.env')];
  for (const file of candidates) {
    if (!fs.existsSync(file)) continue;
    const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eq = trimmed.indexOf('=');
      if (eq === -1) continue;
      const key = trimmed.slice(0, eq).trim();
      const val = trimmed.slice(eq + 1).trim().replace(/^['"]|['"]$/g, '');
      if (!(key in process.env)) {
        process.env[key] = val;
      }
    }
  }
}

loadEnvFile();

const supabaseUrl = process.env.SUPABASE_URL || process.env.PUBLIC_SUPABASE_URL;
const supabaseSecretKey =
  process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseSecretKey) {
  console.error('❌ Faltan variables de entorno para migrar a Supabase:');
  console.error('   - SUPABASE_URL (o PUBLIC_SUPABASE_URL)');
  console.error('   - SUPABASE_SECRET_KEY (o SUPABASE_SERVICE_ROLE_KEY)');
  console.error('   Agrégalas temporalmente a tu terminal o a .env (sin prefijo PUBLIC_).');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseSecretKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const ACRONYMS = new Set(['USB', 'PD', 'BT', 'FM', 'ANC', 'ENC', 'TF', 'MSD', 'HDTV', 'VGA', 'V8', 'C', 'S8', 'LED']);
const FIXES = [
  [/\bAUDIFONO\b/g, 'AUDÍFONO'],
  [/\bCHUPON\b/g, 'CHUPÓN'],
  [/\bSALIDAD\b/g, 'SALIDA'],
  [/\bTIPOC\b/g, 'TIPO C'],
  [/\bMTS\b/g, 'M'],
  [/\bMTRS\b/g, 'M'],
  [/\bIPHONE\b/g, 'iPhone'],
  [/\bCARGA\s+RAPIDA\b/g, 'CARGA RÁPIDA'],
];

function smartCase(s) {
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

function parseDesc(desc) {
  const raw = (desc || '').split('/').map((p) => p.replace(/\s+/g, ' ').trim()).filter(Boolean);
  const parts = [];
  for (const seg of raw) {
    const prev = parts[parts.length - 1];
    if (prev && /\b(CON|DE|EN|Y|A|PARA|DOBLE|TRIPLE)$/i.test(prev)) {
      parts[parts.length - 1] = `${prev} ${seg}`;
    } else {
      parts.push(seg);
    }
  }
  if (!parts.length) return { name: '', specs: [] };
  return { name: smartCase(parts[0]), specs: parts.slice(1).map(smartCase) };
}

function categorize(desc) {
  const d = (desc || '').toUpperCase();
  if (/AUDIFONO|CUELLERA/.test(d)) return 'audifonos';
  if (/CARGADOR|DADO|CIGARRERA|MODULADOR/.test(d)) return 'cargadores';
  if (/CABLE/.test(d)) return 'cables';
  return 'otros';
}

const OVERRIDES = {
  'RD-6142PD': 'Cargador PD / 140W / Tipo C',
};

async function uploadIfExists(localPath, storageKey) {
  if (!fs.existsSync(localPath)) return null;
  const buf = fs.readFileSync(localPath);
  const { error } = await supabase.storage.from(BUCKET).upload(storageKey, buf, {
    upsert: true,
    contentType: 'image/webp',
    cacheControl: '3600',
  });
  if (error) {
    throw new Error(`Error subiendo ${storageKey}: ${error.message}`);
  }
  return storageKey;
}

async function main() {
  const rawProducts = JSON.parse(fs.readFileSync(PRODUCTS_PATH, 'utf8'));
  console.log(`📦 Migrando ${rawProducts.length} productos a Supabase (${supabaseUrl})...`);

  let synced = 0;
  let uploaded = 0;

  for (let i = 0; i < rawProducts.length; i++) {
    const p = rawProducts[i];
    const effectiveDesc = OVERRIDES[p.code] ?? p.desc;
    const category = categorize(effectiveDesc);
    if (category === 'otros') continue;

    const { name, specs } = parseDesc(effectiveDesc);
    const fullKey = await uploadIfExists(
      path.join(IMG_DIR, `${p.code}.webp`),
      `products/${p.code}.webp`,
    );
    const thumbKey = await uploadIfExists(
      path.join(IMG_DIR, `${p.code}-s.webp`),
      `products/${p.code}-s.webp`,
    );
    if (fullKey) uploaded++;

    const { error } = await supabase.from('products').upsert(
      {
        code: p.code,
        name: name || p.code,
        description: effectiveDesc,
        specs,
        category,
        pcs: p.pcs ?? null,
        show_price_public: false,
        image_path: fullKey || `/img/${p.code}.webp`,
        thumb_path: thumbKey || fullKey || `/img/${p.code}-s.webp`,
        in_stock: true,
        is_new: false,
        featured: false,
        sort_order: i,
        active: true,
      },
      { onConflict: 'code' },
    );

    if (error) {
      throw new Error(`Error guardando ${p.code}: ${error.message}`);
    }
    synced++;
    process.stdout.write(`  ✓ ${p.code} (${i + 1}/${rawProducts.length})\r`);
  }

  console.log(`\n\n✅ Migración completa: ${synced} productos sincronizados, ${uploaded} fotos subidas a "${BUCKET}".`);
}

main().catch((err) => {
  console.error('\n❌ Error en migración:', err);
  process.exit(1);
});
