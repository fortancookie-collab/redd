-- =====================================================================
-- REDD · Migración 0002: CMS completo en Supabase
-- Categorías dinámicas, Estándares de especificaciones, Etiquetas,
-- Orden de tarjetas, Orden de inicio y Ajustes de tienda.
-- =====================================================================

-- 1. Ampliar public.products para categorías dinámicas, etiquetas y estándares
alter table public.products
  drop constraint if exists products_category_check;

alter table public.products
  add column if not exists tags text[] not null default '{}',
  add column if not exists spec_values jsonb not null default '{}'::jsonb;

-- 2. Tabla de categorías dinámicas (con estándar de campos de especificaciones)
create table if not exists public.categories (
  id bigint generated always as identity primary key,
  slug text not null unique,
  label text not null,
  label_en text not null default '',
  blurb text not null default '',
  blurb_en text not null default '',
  cover_image text not null default '',
  spec_fields jsonb not null default '[]'::jsonb,
  sort_order integer not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists categories_active_order_idx
  on public.categories (sort_order)
  where active = true;

drop trigger if exists categories_set_updated_at on public.categories;
create trigger categories_set_updated_at
  before update on public.categories
  for each row execute function public.set_updated_at();

-- 3. Tabla de etiquetas personalizadas (badges)
create table if not exists public.tags (
  id bigint generated always as identity primary key,
  slug text not null unique,
  name text not null,
  name_en text not null default '',
  bg_color text not null default '#e10f1a',
  text_color text not null default '#ffffff',
  sort_order integer not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists tags_active_order_idx
  on public.tags (sort_order)
  where active = true;

-- 4. Ampliar public.site_settings con diseño de tarjeta, secciones de inicio y ajustes
alter table public.site_settings
  add column if not exists card_layout jsonb not null default '[
    {"id":"tags","visible":true},
    {"id":"code","visible":true},
    {"id":"name","visible":true},
    {"id":"specs","visible":true},
    {"id":"price","visible":true},
    {"id":"quote","visible":true}
  ]'::jsonb,
  add column if not exists home_sections jsonb not null default '[
    {"id":"hero","visible":true},
    {"id":"categories","visible":true},
    {"id":"vip","visible":true},
    {"id":"closing","visible":true}
  ]'::jsonb,
  add column if not exists store_config jsonb not null default '{
    "gridCols":3,
    "showPcs":true,
    "imageFit":"contain",
    "quoteTextEs":"Cotizar",
    "quoteTextEn":"Quote"
  }'::jsonb;

-- 5. Permisos explícitos para Data API
grant select on public.categories, public.tags to anon, authenticated;
grant insert, update, delete on public.categories, public.tags to authenticated;
grant usage, select on all sequences in schema public to anon, authenticated;

-- 6. Habilitar Row Level Security (RLS)
alter table public.categories enable row level security;
alter table public.tags enable row level security;

-- Políticas: public.categories
drop policy if exists "categories_public_read" on public.categories;
create policy "categories_public_read"
  on public.categories
  for select
  to anon, authenticated
  using (
    active = true
    or ((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin'
  );

drop policy if exists "categories_admin_insert" on public.categories;
create policy "categories_admin_insert"
  on public.categories
  for insert
  to authenticated
  with check (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "categories_admin_update" on public.categories;
create policy "categories_admin_update"
  on public.categories
  for update
  to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
  with check (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "categories_admin_delete" on public.categories;
create policy "categories_admin_delete"
  on public.categories
  for delete
  to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

-- Políticas: public.tags
drop policy if exists "tags_public_read" on public.tags;
create policy "tags_public_read"
  on public.tags
  for select
  to anon, authenticated
  using (
    active = true
    or ((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin'
  );

drop policy if exists "tags_admin_insert" on public.tags;
create policy "tags_admin_insert"
  on public.tags
  for insert
  to authenticated
  with check (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "tags_admin_update" on public.tags;
create policy "tags_admin_update"
  on public.tags
  for update
  to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
  with check (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "tags_admin_delete" on public.tags;
create policy "tags_admin_delete"
  on public.tags
  for delete
  to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

-- 7. Semilla inicial de categorías y estándares
insert into public.categories (slug, label, label_en, blurb, blurb_en, cover_image, spec_fields, sort_order, active)
values
  (
    'cargadores',
    'Cargadores',
    'Chargers',
    'Turbo, PD, de pared y de auto.',
    'Turbo, PD, wall and car chargers.',
    '/img/RD-6146C.webp',
    '[
      {"key":"conector","label":"Tipo de conector","labelEn":"Connector type","placeholder":"Ej. Tipo C","options":["Tipo C","V8","Lightning","USB-A","Tipo C + USB-A"]},
      {"key":"potencia","label":"Potencia (Watts)","labelEn":"Power (Watts)","placeholder":"Ej. 65W","options":["20W","33W","45W","65W","85W","100W","140W"]},
      {"key":"tecnologia","label":"Tecnología","labelEn":"Technology","placeholder":"Ej. PD / GaN","options":["Turbo","PD","QC 3.0","GaN","Auto (12V/24V)"]},
      {"key":"cable","label":"Incluye cable","labelEn":"Includes cable","placeholder":"Ej. Cable Tipo C 1.2m","options":["Sí · Tipo C","Sí · V8","Sí · Lightning","No (solo cubo)"]}
    ]'::jsonb,
    0,
    true
  ),
  (
    'cables',
    'Cables',
    'Cables',
    'Tipo C, Lightning, V8 y reforzados.',
    'Type-C, Lightning, V8 and reinforced.',
    '/img/RD-2087C.webp',
    '[
      {"key":"conector","label":"Tipo de conector","labelEn":"Connector type","placeholder":"Ej. USB-A a Tipo C","options":["Tipo C","Tipo C a Tipo C","V8","Lightning","Tipo C a Lightning"]},
      {"key":"longitud","label":"Longitud","labelEn":"Length","placeholder":"Ej. 1.2m","options":["1m","1.2m","1.5m","2m","3m"]},
      {"key":"potencia","label":"Amperaje / Watts","labelEn":"Current / Watts","placeholder":"Ej. 6A / 65W","options":["2.4A","3A","5A","6A","60W","100W"]},
      {"key":"material","label":"Material","labelEn":"Material","placeholder":"Ej. Trenzado reforzado","options":["Trenzado","Silicona","PVC reforzado","Nylon"]}
    ]'::jsonb,
    1,
    true
  ),
  (
    'audifonos',
    'Audífonos',
    'Headphones',
    'Vincha, inalámbricos y de cuello.',
    'Over-ear, wireless and neckband.',
    '/img/RD-3055BT.webp',
    '[
      {"key":"formato","label":"Formato","labelEn":"Form factor","placeholder":"Ej. Vincha","options":["Vincha","Cuellera","In-ear","TWS"]},
      {"key":"bateria","label":"Batería / Autonomía","labelEn":"Battery life","placeholder":"Ej. 70 horas","options":["20 horas","40 horas","60 horas","70 horas","80 horas"]},
      {"key":"conectividad","label":"Conectividad","labelEn":"Connectivity","placeholder":"Ej. Bluetooth 5.3","options":["Bluetooth","Bluetooth + FM","Cable 3.5mm","Tipo C"]},
      {"key":"extras","label":"Extras","labelEn":"Extras","placeholder":"Ej. ANC, ENC, IPX6","options":["ANC","ENC","IPX6","Micrófono HD","Tarjeta TF"]}
    ]'::jsonb,
    2,
    true
  )
on conflict (slug) do nothing;

-- 8. Semilla inicial de etiquetas
insert into public.tags (slug, name, name_en, bg_color, text_color, sort_order, active)
values
  ('nuevo', 'NUEVO', 'NEW', '#e10f1a', '#ffffff', 0, true),
  ('top-ventas', 'TOP VENTAS', 'BEST SELLER', '#121214', '#ffffff', 1, true),
  ('oferta', 'OFERTA', 'SALE', '#0b6b3a', '#ffffff', 2, true),
  ('carga-rapida', 'CARGA RÁPIDA', 'FAST CHARGE', '#fdeced', '#b30b14', 3, true)
on conflict (slug) do nothing;
