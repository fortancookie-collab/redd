-- =====================================================================
-- REDD · Esquema de base de datos para Supabase (PostgreSQL)
-- Cómo usarlo: Supabase → SQL Editor → pegar todo → Run.
-- Todavía NO está conectado a la web: la web usa datos de ejemplo
-- (src/lib/mock-data.ts). Este archivo es el siguiente paso.
-- =====================================================================

-- ---------- Tipos ----------
create type user_role      as enum ('merchant', 'admin');
create type plan_id        as enum ('basic', 'pro', 'premium');
create type store_status   as enum ('pending', 'active', 'suspended');
create type product_status as enum ('pending', 'approved', 'rejected');

-- ---------- Perfiles (1 por usuario de Supabase Auth) ----------
create table profiles (
  id          uuid primary key references auth.users on delete cascade,
  role        user_role not null default 'merchant',
  full_name   text,
  created_at  timestamptz not null default now()
);

create or replace function is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'admin');
$$;

-- Crear el perfil automáticamente al registrarse.
create or replace function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, full_name) values (new.id, new.raw_user_meta_data->>'full_name');
  return new;
end;
$$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function handle_new_user();

-- ---------- Planes ----------
create table plans (
  id              plan_id primary key,
  price_pen       numeric(10,2) not null,   -- soles por mes
  max_products    int,            -- null = ilimitado
  featured_slots  int not null default 0
);
insert into plans values ('basic', 99, 20, 0), ('pro', 299, 200, 3), ('premium', 649, null, 10);

-- ---------- Categorías (textos en los 4 idiomas) ----------
create table categories (
  slug     text primary key,
  icon     text not null,
  name_es  text not null,
  name_zh  text not null,
  name_en  text not null,
  name_pt  text not null,
  position int not null default 0
);

-- ---------- Tiendas ----------
create table stores (
  id               uuid primary key default gen_random_uuid(),
  owner_id         uuid not null references profiles on delete cascade,
  slug             text unique not null,
  name             text not null,
  name_zh          text,
  city             text not null,
  province         text,
  whatsapp         text not null check (whatsapp ~ '^[0-9]{8,15}$'),  -- con código de país, solo dígitos
  logo_path        text,
  banner_path      text,
  description      jsonb not null default '{}',  -- {"zh": "...", "es": "..."}
  plan             plan_id not null default 'basic',
  plan_renews_at   date,
  status           store_status not null default 'pending',
  verified         boolean not null default false,
  years_in_business int,
  created_at       timestamptz not null default now()
);
create index on stores (owner_id);
create index on stores (status);

-- ---------- Productos ----------
create table products (
  id           uuid primary key default gen_random_uuid(),
  store_id     uuid not null references stores on delete cascade,
  category     text not null references categories,
  title        jsonb not null,               -- {"zh": "...", "es": "...", "en": "...", "pt": "..."}
  description  jsonb not null default '{}',
  images       text[] not null check (array_length(images, 1) between 1 and 6),
  price_min    numeric(10,2) not null check (price_min >= 0),  -- soles (PEN)
  price_max    numeric(10,2) not null check (price_max >= price_min),
  moq          int not null default 1 check (moq > 0),
  unit         jsonb not null default '{}',
  featured     boolean not null default false,
  status       product_status not null default 'pending',
  views        int not null default 0,
  contacts     int not null default 0,
  created_at   timestamptz not null default now(),
  check (title ? 'zh')
);
create index on products (store_id);
create index on products (status, category);

-- Los comerciantes no pueden auto-aprobarse ni auto-destacarse,
-- y no pueden pasar el límite de productos de su plan.
create or replace function products_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  limit_n int;
  used_n  int;
begin
  if not is_admin() then
    if tg_op = 'INSERT' then
      new.status := 'pending';
      new.featured := false;
      new.views := 0;
      new.contacts := 0;
      select p.max_products into limit_n
        from stores s join plans p on p.id = s.plan where s.id = new.store_id;
      select count(*) into used_n from products where store_id = new.store_id and status <> 'rejected';
      if limit_n is not null and used_n >= limit_n then
        raise exception 'plan_limit_reached';
      end if;
    else
      -- Al editar, el producto vuelve a revisión y no puede cambiar estado/destacado/contadores.
      new.status := case when old.status = 'rejected' then 'rejected' else 'pending' end;
      new.featured := old.featured;
      new.views := old.views;
      new.contacts := old.contacts;
    end if;
  end if;
  return new;
end;
$$;
create trigger products_guard before insert or update on products
  for each row execute function products_guard();

-- Los comerciantes no pueden cambiarse el plan, el estado ni la verificación.
create or replace function stores_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then
    if tg_op = 'INSERT' then
      new.status := 'pending';
      new.verified := false;
      new.plan_renews_at := null;
    else
      new.status := old.status;
      new.verified := old.verified;
      new.plan := old.plan;
      new.plan_renews_at := old.plan_renews_at;
    end if;
  end if;
  return new;
end;
$$;
create trigger stores_guard before insert or update on stores
  for each row execute function stores_guard();

-- ---------- Clics en "Contactar por WhatsApp" (estadísticas) ----------
create table contact_events (
  id          bigint generated always as identity primary key,
  product_id  uuid references products on delete cascade,
  store_id    uuid not null references stores on delete cascade,
  locale      text,
  created_at  timestamptz not null default now()
);
create index on contact_events (store_id, created_at);

-- Llamar desde la web (también sin sesión): select register_contact('<product_id>', 'es');
create or replace function register_contact(p_product uuid, p_locale text) returns void
language plpgsql security definer set search_path = public as $$
declare s uuid;
begin
  select store_id into s from products where id = p_product and status = 'approved';
  if s is null then return; end if;
  insert into contact_events (product_id, store_id, locale)
    values (p_product, s, left(p_locale, 5));
  update products set contacts = contacts + 1 where id = p_product;
end;
$$;

create or replace function register_view(p_product uuid) returns void
language sql security definer set search_path = public as $$
  update products set views = views + 1 where id = p_product and status = 'approved';
$$;

-- ---------- Pedidos de cambio de plan ----------
create table plan_requests (
  id          bigint generated always as identity primary key,
  store_id    uuid not null references stores on delete cascade,
  plan        plan_id not null,
  status      text not null default 'open' check (status in ('open', 'done', 'cancelled')),
  created_at  timestamptz not null default now()
);

-- =====================================================================
-- Seguridad por filas (RLS): quién puede leer y escribir qué
-- =====================================================================
alter table profiles       enable row level security;
alter table plans          enable row level security;
alter table categories     enable row level security;
alter table stores         enable row level security;
alter table products       enable row level security;
alter table contact_events enable row level security;
alter table plan_requests  enable row level security;

-- Perfiles: cada uno ve el suyo; el admin ve todos.
create policy "perfil propio" on profiles for select using (id = auth.uid() or is_admin());
create policy "admin edita perfiles" on profiles for update using (is_admin());

-- Planes y categorías: lectura pública; solo admin escribe.
create policy "planes públicos" on plans for select using (true);
create policy "admin planes" on plans for all using (is_admin()) with check (is_admin());
create policy "categorías públicas" on categories for select using (true);
create policy "admin categorías" on categories for all using (is_admin()) with check (is_admin());

-- Tiendas: el público ve las activas; el dueño ve y edita la suya; admin todo.
create policy "tiendas activas públicas" on stores for select
  using (status = 'active' or owner_id = auth.uid() or is_admin());
create policy "crear mi tienda" on stores for insert with check (owner_id = auth.uid());
create policy "editar mi tienda" on stores for update using (owner_id = auth.uid() or is_admin());
create policy "admin borra tiendas" on stores for delete using (is_admin());

-- Productos: el público ve los aprobados de tiendas activas; el dueño los suyos; admin todo.
create policy "productos públicos" on products for select using (
  (status = 'approved' and exists (select 1 from stores s where s.id = store_id and s.status = 'active'))
  or exists (select 1 from stores s where s.id = store_id and s.owner_id = auth.uid())
  or is_admin()
);
create policy "crear producto en mi tienda" on products for insert with check (
  exists (select 1 from stores s where s.id = store_id and s.owner_id = auth.uid() and s.status = 'active')
  or is_admin()
);
create policy "editar mis productos" on products for update using (
  exists (select 1 from stores s where s.id = store_id and s.owner_id = auth.uid()) or is_admin()
);
create policy "borrar mis productos" on products for delete using (
  exists (select 1 from stores s where s.id = store_id and s.owner_id = auth.uid()) or is_admin()
);

-- Contactos: solo el dueño de la tienda y el admin los leen (se escriben con register_contact).
create policy "ver mis contactos" on contact_events for select using (
  exists (select 1 from stores s where s.id = store_id and s.owner_id = auth.uid()) or is_admin()
);

-- Pedidos de plan: el dueño crea y ve los suyos; admin gestiona.
create policy "ver mis pedidos de plan" on plan_requests for select using (
  exists (select 1 from stores s where s.id = store_id and s.owner_id = auth.uid()) or is_admin()
);
create policy "pedir plan" on plan_requests for insert with check (
  exists (select 1 from stores s where s.id = store_id and s.owner_id = auth.uid())
);
create policy "admin pedidos de plan" on plan_requests for update using (is_admin());

grant execute on function register_contact(uuid, text) to anon, authenticated;
grant execute on function register_view(uuid) to anon, authenticated;

-- =====================================================================
-- Fotos (Supabase Storage)
-- Cada comerciante sube a la carpeta con su ID de usuario: <user_id>/archivo.jpg
-- =====================================================================
insert into storage.buckets (id, name, public) values ('store-media', 'store-media', true)
  on conflict (id) do nothing;

create policy "fotos públicas" on storage.objects for select using (bucket_id = 'store-media');
create policy "subir a mi carpeta" on storage.objects for insert to authenticated
  with check (bucket_id = 'store-media' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "borrar de mi carpeta" on storage.objects for delete to authenticated
  using (bucket_id = 'store-media' and (storage.foldername(name))[1] = auth.uid()::text);

-- ---------- Datos iniciales: categorías ----------
insert into categories (slug, icon, name_es, name_zh, name_en, name_pt, position) values
  ('apparel', 'Shirt', 'Ropa', '服装', 'Apparel', 'Roupas', 1),
  ('shoes', 'Footprints', 'Calzado', '鞋类', 'Shoes', 'Calçados', 2),
  ('electronics', 'Smartphone', 'Electrónica', '电子产品', 'Electronics', 'Eletrônicos', 3),
  ('home', 'Sofa', 'Hogar y cocina', '家居厨房', 'Home & kitchen', 'Casa e cozinha', 4),
  ('beauty', 'Sparkles', 'Belleza', '美妆个护', 'Beauty', 'Beleza', 5),
  ('toys', 'ToyBrick', 'Juguetes', '玩具', 'Toys', 'Brinquedos', 6),
  ('bags', 'ShoppingBag', 'Bolsos y accesorios', '箱包配饰', 'Bags & accessories', 'Bolsas e acessórios', 7),
  ('sports', 'Dumbbell', 'Deportes', '运动户外', 'Sports', 'Esportes', 8),
  ('tools', 'Wrench', 'Herramientas', '五金工具', 'Tools', 'Ferramentas', 9),
  ('jewelry', 'Gem', 'Joyería', '珠宝首饰', 'Jewelry', 'Joias', 10);

-- Para hacerte administrador (después de registrarte en la web):
-- update profiles set role = 'admin' where id = (select id from auth.users where email = 'tu@correo.com');
