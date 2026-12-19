# Guía de conexión: REDD + Supabase

El sitio **REDD** ya está preparado para trabajar con **Supabase** (Postgres + Row Level Security + Auth + Storage). Mientras no configures el archivo `.env`, funciona en **Modo Local de Prueba** usando `localStorage`.

---

## Paso 1 · Crear tu nueva organización en Supabase

1. Entra a [https://supabase.com/dashboard/new](https://supabase.com/dashboard/new).
2. Crea una **nueva organización** llamada **`REDD`** (separada de tu organización `Cambio fisico`).
3. Cuando la organización exista, avísame en el chat y yo puedo crear automáticamente el proyecto **`redd`** en **`us-east-1`**, ejecutar el esquema SQL y dejarlo conectado — o puedes crearlo tú mismo en esa pantalla.

---

## Paso 2 · Crear tablas, RLS y bucket de imágenes

Ejecuta el archivo [20260418000001_initial_schema.sql](file:///supabase/migrations/20260418000001_initial_schema.sql) en el **SQL Editor** de tu proyecto `redd` en Supabase (o automatiza todas las migraciones con GitHub Actions como se indica abajo).

Esto crea:
- **`public.products`** → Catálogo completo (`code`, `name`, `specs`, `category`, `pcs`, `price_usd`, `show_price_public`, `in_stock`, `is_new`, `active`, etc.).
- **`public.leads`** → Clientes potenciales (Acceso Anticipado / Lista VIP y búsquedas sin resultado).
- **`public.site_settings`** → Configuración general (WhatsApp, moneda `USD`).
- **Bucket `product-images`** → Almacenamiento público de fotos (subida/edición/borrado restringido solo al admin).
- **Seguridad RLS**:
  - Los visitantes públicos (`anon`) solo pueden **leer** productos activos y **crear** registros en `leads` (nunca pueden leer los datos de otros clientes).
  - Solo usuarios con `app_metadata.role = "admin"` pueden administrar productos, subir fotos y ver/exportar leads.

---

## Paso 3 · Configurar variables de entorno (`.env`)

Copia [`.env.example`](file:///.env.example) como `.env` en la raíz del proyecto y completa tus claves desde **Project Settings → API Keys**:

```env
PUBLIC_SUPABASE_URL=https://TU-PROYECTO.supabase.co
PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
```

> Nunca expongas la clave `SUPABASE_SECRET_KEY` ni `service_role` con el prefijo `PUBLIC_`.

---

## Paso 4 · Crear tu usuario Administrador

1. En Supabase Dashboard ve a **Authentication → Users → Add user → Create new user**.
2. Crea tu usuario con correo y contraseña (marca **Auto Confirm User**).
3. Abre el **SQL Editor** y asígnale el rol `admin` en **`raw_app_meta_data`** (nunca en `user_metadata`):

```sql
update auth.users
set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role":"admin"}'::jsonb
where email = 'tu-correo@ejemplo.com';
```

4. Cierra sesión y vuelve a entrar en `/admin/` para que el JWT incluya el rol `admin`.

---

## Paso 5 · Migrar el catálogo actual y fotos a Supabase

En tu terminal ejecuta (pasando tu clave secreta **solo** para este script local):

```powershell
$env:SUPABASE_SECRET_KEY="sb_secret_..."
npm.cmd run seed:supabase
```

Esto sube las imágenes `.webp` de `public/img/` al bucket **`product-images`** e inserta/actualiza los productos de `src/data/products.json` en `public.products` (manteniendo **Cotizar por WhatsApp** sin precios públicos por defecto).

---

## Automatizar migraciones con GitHub Actions (sin copiar SQL a mano)

El repositorio incluye el workflow [`.github/workflows/supabase-migrations.yml`](file:///.github/workflows/supabase-migrations.yml), que aplica automáticamente cualquier nueva migración en `supabase/migrations/` al hacer push a `main`.

1. En **Supabase Dashboard** → botón **Connect** → pestaña **Connection string** → selecciona **Session pooler** (URI) y copia el enlace reemplazando `[YOUR-PASSWORD]` por la contraseña de tu base de datos.
2. En **GitHub** → tu repositorio → **Settings → Secrets and variables → Actions → New repository secret**:
   - **Name:** `SUPABASE_DB_URL`
   - **Secret:** la URI copiada (nunca la subas al código ni al chat).
3. A partir de ahí, cada nueva migración en `supabase/migrations/` se aplicará sola (y puedes ejecutarla manualmente desde **Actions → Deploy Supabase Migrations → Run workflow**).
