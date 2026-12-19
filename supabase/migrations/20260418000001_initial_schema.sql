-- =====================================================================
-- REDD · Esquema inicial en Supabase (Postgres + RLS + Storage)
-- Ejecutar en el proyecto "redd" (SQL Editor o Supabase CLI).
-- =====================================================================

-- 1. Función trigger para mantener updated_at al día (security invoker)
create or replace function public.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- 2. Tabla de productos
create table if not exists public.products (
  id bigint generated always as identity primary key,
  code text not null unique,
  name text not null,
  description text not null default '',
  specs text[] not null default '{}',
  category text not null check (category in ('cargadores', 'cables', 'audifonos', 'otros')),
  pcs integer check (pcs is null or pcs >= 0),
  price_usd numeric(10, 2) check (price_usd is null or price_usd >= 0),
  show_price_public boolean not null default false,
  image_path text not null default '',
  thumb_path text not null default '',
  in_stock boolean not null default true,
  is_new boolean not null default false,
  featured boolean not null default false,
  sort_order integer not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists products_category_active_idx
  on public.products (category, sort_order)
  where active = true;

drop trigger if exists products_set_updated_at on public.products;
create trigger products_set_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

-- 3. Tabla de leads / clientes potenciales
create table if not exists public.leads (
  id bigint generated always as identity primary key,
  name text not null,
  whatsapp text not null,
  email text,
  business_name text,
  city text,
  interests text[] not null default '{Todo}',
  source text not null default 'acceso_anticipado'
    check (source in ('acceso_anticipado', 'busqueda_sin_resultado', 'modal_categoria')),
  product_code text,
  notes text,
  status text not null default 'nuevo'
    check (status in ('nuevo', 'contactado', 'cliente')),
  created_at timestamptz not null default now()
);

create index if not exists leads_status_created_idx
  on public.leads (status, created_at desc);

-- 4. Configuración general del sitio
create table if not exists public.site_settings (
  key text primary key,
  whatsapp_number text,
  currency text not null default 'USD',
  updated_at timestamptz not null default now()
);

drop trigger if exists site_settings_set_updated_at on public.site_settings;
create trigger site_settings_set_updated_at
  before update on public.site_settings
  for each row execute function public.set_updated_at();

-- 5. Permisos explícitos para Data API (separado de RLS)
grant usage on schema public to anon, authenticated;

grant select on public.products, public.site_settings to anon, authenticated;
grant insert on public.leads to anon, authenticated;

grant insert, update, delete on public.products, public.site_settings to authenticated;
grant select, update, delete on public.leads to authenticated;

grant usage, select on all sequences in schema public to anon, authenticated;

-- 6. Habilitar Row Level Security (RLS) en todas las tablas expuestas
alter table public.products enable row level security;
alter table public.leads enable row level security;
alter table public.site_settings enable row level security;

-- NOTA DE SEGURIDAD:
-- El rol de administrador se valida contra app_metadata (no editable por el usuario),
-- NUNCA contra user_metadata.

-- Políticas: public.products
drop policy if exists "products_public_read" on public.products;
create policy "products_public_read"
  on public.products
  for select
  to anon, authenticated
  using (
    active = true
    or ((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin'
  );

drop policy if exists "products_admin_insert" on public.products;
create policy "products_admin_insert"
  on public.products
  for insert
  to authenticated
  with check (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "products_admin_update" on public.products;
create policy "products_admin_update"
  on public.products
  for update
  to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
  with check (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "products_admin_delete" on public.products;
create policy "products_admin_delete"
  on public.products
  for delete
  to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

-- Políticas: public.leads
drop policy if exists "leads_public_insert" on public.leads;
create policy "leads_public_insert"
  on public.leads
  for insert
  to anon, authenticated
  with check (status = 'nuevo');

drop policy if exists "leads_admin_select" on public.leads;
create policy "leads_admin_select"
  on public.leads
  for select
  to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "leads_admin_update" on public.leads;
create policy "leads_admin_update"
  on public.leads
  for update
  to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
  with check (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "leads_admin_delete" on public.leads;
create policy "leads_admin_delete"
  on public.leads
  for delete
  to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

-- Políticas: public.site_settings
drop policy if exists "site_settings_public_read" on public.site_settings;
create policy "site_settings_public_read"
  on public.site_settings
  for select
  to anon, authenticated
  using (true);

drop policy if exists "site_settings_admin_insert" on public.site_settings;
create policy "site_settings_admin_insert"
  on public.site_settings
  for insert
  to authenticated
  with check (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "site_settings_admin_update" on public.site_settings;
create policy "site_settings_admin_update"
  on public.site_settings
  for update
  to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
  with check (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "site_settings_admin_delete" on public.site_settings;
create policy "site_settings_admin_delete"
  on public.site_settings
  for delete
  to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

-- 7. Bucket de Storage para fotos de productos
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'product-images',
  'product-images',
  true,
  5242880,
  array['image/webp', 'image/jpeg', 'image/png']
)
on conflict (id) do nothing;

-- Lectura pública de imágenes de productos
drop policy if exists "product_images_public_select" on storage.objects;
create policy "product_images_public_select"
  on storage.objects
  for select
  to public
  using (bucket_id = 'product-images');

-- Upsert en Storage requiere INSERT + SELECT + UPDATE para el admin
drop policy if exists "product_images_admin_insert" on storage.objects;
create policy "product_images_admin_insert"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'product-images'
    and ((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin'
  );

drop policy if exists "product_images_admin_update" on storage.objects;
create policy "product_images_admin_update"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'product-images'
    and ((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin'
  )
  with check (
    bucket_id = 'product-images'
    and ((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin'
  );

drop policy if exists "product_images_admin_delete" on storage.objects;
create policy "product_images_admin_delete"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'product-images'
    and ((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin'
  );

-- Valor inicial de configuración
insert into public.site_settings (key, whatsapp_number, currency)
values ('default', '8619550553332', 'USD')
on conflict (key) do nothing;
