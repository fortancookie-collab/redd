# REDD

Una vitrina para que tiendas y comerciantes (empezando por Mesa Redonda) muestren sus
productos. **En la web no se vende**: el comprador contacta al comerciante por **WhatsApp**.
Los precios están en **soles**. Los comerciantes pagan una **suscripción mensual**.

Está hecha en **Next.js 16 + Tailwind CSS 4**, en 4 idiomas: español, chino, inglés y portugués.
Hoy funciona con **datos de ejemplo**. La base de datos real (Supabase) ya está diseñada,
pero todavía no está conectada.

## Cómo abrirla

```bash
cd web
npm install      # solo la primera vez
npm run dev      # abre http://localhost:3000
```

## Qué hay

| Página | Ruta | Qué hace |
|---|---|---|
| Inicio | `/es` | Portada, categorías, destacados, tiendas, novedades |
| Buscador | `/es/search?q=…` | Búsqueda en los 4 idiomas, filtros por categoría, precio y orden |
| Categoría | `/es/category/shoes` | Productos de una categoría |
| Producto | `/es/product/p1` | Fotos, precio referencial, pedido mínimo, **botón WhatsApp** |
| Tienda | `/es/store/guangzhou-moda-lin` | Perfil del comerciante y sus productos |
| Tiendas | `/es/stores` | Listado de comerciantes |
| Favoritos | `/es/favorites` | Productos guardados y tiendas seguidas (en el navegador) |
| Para comerciantes | `/es/sell` | Beneficios, **planes y precios**, preguntas frecuentes |
| Registro | `/es/register` | Solicitud para abrir una tienda |
| Entrar | `/es/login` | Botones de **demo**: comerciante o administrador |
| Panel del comerciante | `/es/dashboard` | Estadísticas, subir productos con fotos, datos de la tienda y WhatsApp, plan |
| Administración | `/es/admin` | Ingresos, aprobar comerciantes y productos |

Cambiando `/es` por `/zh`, `/en` o `/pt` se ve en otro idioma. Al entrar a `/` se elige
el idioma según el navegador.

### Contacto por WhatsApp

- Es el único medio de contacto. El comerciante pone su número al registrarse (obligatorio)
  y lo puede cambiar en "Mi tienda".
- El botón abre WhatsApp con un **mensaje ya escrito** y el enlace al producto. Si el
  comprador usa la web en otro idioma, el mensaje va también en español.
- Cada clic se cuenta como "contacto" en el panel del comerciante.
- Los WhatsApp de las tiendas de ejemplo son números `+51 000…`, que no existen en Perú,
  así la demo no le escribe a nadie real.

### Precios en soles

Los precios se guardan y se muestran en soles (S/). Si un visitante elige otra moneda en el
menú del globo (dólares, pesos, reales, bolivianos…), debajo del precio ve el aproximado.
El tipo de cambio se actualiza solo cada pocas horas (open.er-api.com); si ese servicio
falla, se usan los valores de respaldo de `src/config/currencies.ts`.

### Compartir producto

Botón junto al título del producto. En el celular abre el menú de compartir del teléfono;
en la PC ofrece WhatsApp, Facebook, Telegram y copiar enlace. Al pegar el enlace en
WhatsApp o Facebook se ve la foto, el título y la descripción del producto.

### Planes de ejemplo

| Plan | Precio | Productos | Destacados en el inicio |
|---|---|---|---|
| Básico | S/ 99/mes | 20 | — |
| Pro | S/ 299/mes | 200 | 3 |
| Premium | S/ 649/mes | Ilimitados | 10 |

Se cambian en `src/lib/mock-data.ts` (y en `supabase/schema.sql`).

## Archivos importantes

```
src/config/site.ts            Nombre de la plataforma, idiomas, dirección pública
src/i18n/dictionaries/*.json  Todos los textos de la web en cada idioma
src/lib/mock-data.ts          Datos de ejemplo (tiendas, productos, planes)
src/lib/data.ts               Funciones que leen los datos → acá se conecta Supabase
src/lib/local-store.ts        Lo que se guarda en el navegador (favoritos y demo)
src/app/[lang]/…              Las páginas
src/components/…              Partes reutilizables (tarjetas, encabezado, botón WhatsApp…)
supabase/schema.sql           Base de datos lista para Supabase, con seguridad por usuario
```

Para cambiar el nombre, editá `src/config/site.ts`. El logo está en `public/brand/` y el ícono de la pestaña en `src/app/icon.png`.

## Limitaciones de la demo

- **Datos de ejemplo**: las tiendas y sus números de WhatsApp son inventados. Las fotos son de
  [Unsplash](https://unsplash.com) (licencia libre).
- **Sin cuentas reales**: el inicio de sesión es un botón de demo. Lo que sube el comerciante
  de prueba, y lo que aprueba el administrador, se guarda solo en ese navegador. No aparece
  en la web pública.
- **Sin cobros automáticos**: el plan lo activa el equipo a mano.
- **Traducción**: los productos de ejemplo vienen traducidos. Con productos reales, los
  títulos que escriba el comerciante habrá que traducirlos (manual o automático).

## Próximos pasos sugeridos

1. Crear el proyecto en Supabase, ejecutar `supabase/schema.sql` y completar `.env.local`.
2. Reemplazar `src/lib/data.ts` por consultas a Supabase. Conectar login, subida de fotos
   (Storage) y el contador de contactos (`register_contact`).
3. Traducción automática de títulos y descripciones al publicar.
4. Cobro de suscripciones con un proveedor de pagos que funcione en Perú.
5. Publicar la web (por ejemplo en Vercel) con un dominio propio.
6. App para Android e iPhone (React Native / Expo) usando la misma base de datos.

## Publicada en EasyPanel

- Dirección: https://redd-redd.a21kvf.easypanel.host
- Servicio `redd` del proyecto `redd`. Se compila con el `Dockerfile` de esta carpeta.
- El dominio apunta al puerto **3000**.
- Para actualizarla: comprimir esta carpeta **sin** `node_modules` ni `.next`, subir el zip en
  EasyPanel → redd → Fuente → Subir, y apretar **Implementar**.

## Comandos

```bash
npm run dev     # desarrollo
npm run build   # compilación de producción (verifica que todo esté bien)
npm run start   # sirve la versión compilada
npm run lint    # revisa el código
```
