-- =====================================================================
-- REDD · Migración 0003: Endurecimiento de seguridad
--   1. Tabla privada public.product_prices (solo admin) para que los precios
--      con show_price_public = false nunca salgan en la API pública.
--   2. Validaciones de tamaño y formato en el servidor (CHECK constraints).
--   3. Protección anti-spam y límite de envíos en public.leads (esquema private).
--   4. Permisos mínimos en secuencias para el rol anon.
-- Script idempotente: se puede ejecutar de forma segura más de una vez.
-- =====================================================================

-- 1. Tabla privada de precios mayoristas (exclusiva para administradores)
create table if not exists public.product_prices (
  product_id bigint primary key references public.products(id) on delete cascade,
  price_usd numeric(10, 2) check (price_usd is null or price_usd >= 0),
  updated_at timestamptz not null default now()
);

drop trigger if exists product_prices_set_updated_at on public.product_prices;
create trigger product_prices_set_updated_at
  before update on public.product_prices
  for each row execute function public.set_updated_at();

-- Migrar precios existentes sin perder datos
insert into public.product_prices (product_id, price_usd)
select id, price_usd
from public.products
where price_usd is not null
on conflict (product_id) do update
  set price_usd = excluded.price_usd;

-- Limpiar precios ocultos en la tabla pública
update public.products
set price_usd = null
where show_price_public = false
  and price_usd is not null;

-- Permisos estrictos: anon nunca puede consultar product_prices
revoke all on public.product_prices from public, anon;
grant select, insert, update, delete on public.product_prices to authenticated;

alter table public.product_prices enable row level security;

drop policy if exists "product_prices_admin_select" on public.product_prices;
create policy "product_prices_admin_select"
  on public.product_prices
  for select
  to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "product_prices_admin_insert" on public.product_prices;
create policy "product_prices_admin_insert"
  on public.product_prices
  for insert
  to authenticated
  with check (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "product_prices_admin_update" on public.product_prices;
create policy "product_prices_admin_update"
  on public.product_prices
  for update
  to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
  with check (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "product_prices_admin_delete" on public.product_prices;
create policy "product_prices_admin_delete"
  on public.product_prices
  for delete
  to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

-- Asegurar en base de datos que products.price_usd siempre sea NULL si está oculto
create or replace function public.enforce_product_price_visibility()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.show_price_public = false then
    new.price_usd := null;
  end if;
  return new;
end;
$$;

drop trigger if exists products_enforce_price_visibility on public.products;
create trigger products_enforce_price_visibility
  before insert or update on public.products
  for each row execute function public.enforce_product_price_visibility();

-- 2. Validaciones de tamaño y formato en el servidor (idempotentes)
do $$
begin
  -- public.leads
  if not exists (
    select 1 from pg_constraint where conname = 'leads_name_len_chk' and conrelid = 'public.leads'::regclass
  ) then
    alter table public.leads
      add constraint leads_name_len_chk
      check (char_length(trim(name)) between 2 and 120) not valid;
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'leads_whatsapp_len_chk' and conrelid = 'public.leads'::regclass
  ) then
    alter table public.leads
      add constraint leads_whatsapp_len_chk
      check (char_length(trim(whatsapp)) between 7 and 30) not valid;
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'leads_email_fmt_chk' and conrelid = 'public.leads'::regclass
  ) then
    alter table public.leads
      add constraint leads_email_fmt_chk
      check (
        email is null
        or (char_length(email) <= 160 and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$')
      ) not valid;
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'leads_notes_len_chk' and conrelid = 'public.leads'::regclass
  ) then
    alter table public.leads
      add constraint leads_notes_len_chk
      check (notes is null or char_length(notes) <= 500) not valid;
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'leads_city_len_chk' and conrelid = 'public.leads'::regclass
  ) then
    alter table public.leads
      add constraint leads_city_len_chk
      check (city is null or char_length(city) <= 120) not valid;
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'leads_business_len_chk' and conrelid = 'public.leads'::regclass
  ) then
    alter table public.leads
      add constraint leads_business_len_chk
      check (business_name is null or char_length(business_name) <= 120) not valid;
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'leads_product_code_len_chk' and conrelid = 'public.leads'::regclass
  ) then
    alter table public.leads
      add constraint leads_product_code_len_chk
      check (product_code is null or char_length(product_code) <= 60) not valid;
  end if;

  -- public.tags
  if not exists (
    select 1 from pg_constraint where conname = 'tags_bg_color_hex_chk' and conrelid = 'public.tags'::regclass
  ) then
    alter table public.tags
      add constraint tags_bg_color_hex_chk
      check (bg_color ~ '^#[0-9a-fA-F]{3,8}$') not valid;
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'tags_text_color_hex_chk' and conrelid = 'public.tags'::regclass
  ) then
    alter table public.tags
      add constraint tags_text_color_hex_chk
      check (text_color ~ '^#[0-9a-fA-F]{3,8}$') not valid;
  end if;

  -- public.products
  if not exists (
    select 1 from pg_constraint where conname = 'products_code_len_chk' and conrelid = 'public.products'::regclass
  ) then
    alter table public.products
      add constraint products_code_len_chk
      check (char_length(trim(code)) between 1 and 60) not valid;
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'products_name_len_chk' and conrelid = 'public.products'::regclass
  ) then
    alter table public.products
      add constraint products_name_len_chk
      check (char_length(trim(name)) between 1 and 200) not valid;
  end if;
end $$;

-- 3. Protección anti-spam y límite de envíos en public.leads (esquema privado)
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create or replace function private.guard_leads_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_wa_digits text;
  v_recent_dup boolean;
  v_recent_burst integer;
begin
  -- Normalizar solo dígitos para evitar duplicados con espacios/guiones
  v_wa_digits := regexp_replace(coalesce(new.whatsapp, ''), '\D', '', 'g');
  if char_length(v_wa_digits) < 7 then
    raise exception 'Ingresa un número de WhatsApp válido.' using errcode = 'P0001';
  end if;

  -- Anti-duplicados: mismo número en los últimos 3 minutos
  select exists (
    select 1
    from public.leads l
    where regexp_replace(coalesce(l.whatsapp, ''), '\D', '', 'g') = v_wa_digits
      and l.created_at > now() - interval '3 minutes'
  ) into v_recent_dup;

  if v_recent_dup then
    raise exception 'Ya recibimos tu registro hace un momento. Intenta en unos minutos.'
      using errcode = 'P0001';
  end if;

  -- Límite global contra bots: máximo 25 registros por minuto
  select count(*)
  into v_recent_burst
  from public.leads l
  where l.created_at > now() - interval '1 minute';

  if v_recent_burst >= 25 then
    raise exception 'Demasiadas solicitudes en este momento. Intenta en un minuto.'
      using errcode = 'P0001';
  end if;

  -- Garantizar estado inicial seguro
  new.status := 'nuevo';
  return new;
end;
$$;

revoke all on function private.guard_leads_insert() from public, anon, authenticated;

drop trigger if exists leads_rate_limit_guard on public.leads;
create trigger leads_rate_limit_guard
  before insert on public.leads
  for each row execute function private.guard_leads_insert();

-- 4. Permisos mínimos de secuencias para el rol anon
revoke all on all sequences in schema public from anon;
grant usage, select on sequence public.leads_id_seq to anon;
