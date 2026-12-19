# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack
Astro (static) + Motion for animation + plain CSS + Supabase (Postgres, RLS, Auth, Storage).

## Users
Wholesale buyers and retailers of mobile accessories (shops, distributors) browsing on phone or desktop, who need to see the range, find a model code quickly, and ask for a quote. Catalog quantities are per box (PCS), so the audience buys in bulk. [Inferred from catalogo-redd-HD-v3.xlsx; confirm.]

## Product Purpose
Show the REDD range (chargers, cables, headphones, power banks, speakers, stands) as a clean, fast web catalog. Success: a visitor finds a product and taps "cotizar" to open WhatsApp with that model prefilled, or leaves their WhatsApp in the early-access list.

## Positioning
REDD presented as a clean, consistent accessories line, not a marketplace listing: one brand, consistent product photography, model codes as the shared language with buyers.

## Operating Context
Source data: `C:\Users\Anthony\Desktop\new catalogo redd\catalogo-redd-HD-v3.xlsx` (sheet "Lista": Pág., Código, Descripción, PCS, Foto), 92 product photos in `fotos\` (named by model code), 94 catalog pages in `paginas\`, PDF `catalogo-redd-v7.pdf`. Language: Spanish.

## Capabilities and Constraints
- Catalog with search and category filters, one WhatsApp quote button per product.
- Admin panel (`/admin/`) backed by Supabase for managing catalog, USD prices, photos, and early-access leads.
- Public prices stay hidden by default (`show_price_public = false`); quote happens via WhatsApp.
- Only `RD-` products are shown. `OC-` (ONCE-branded boxes), `KSC-` and `JX-` are excluded unless the user says otherwise. [Confirm KSC-/JX-.]
- Backgrounds of the product photos are removed so products sit on white.

## Brand Commitments
- Name on the site: **REDD** (pure brand name across titles, header, footer, logo, and WhatsApp messages).
- Existing logo is a red hexagon with a white rounded "R".
- Page is white, minimal, modern, interactive and animated. Colors: base red / black / white.

## Evidence on Hand
Real product photos and spec lines per model. Absent: prices, customer testimonials, company address/contact. Do not fabricate them.

## Product Principles
1. The product photo is the hero; interface recedes.
2. Model code is the primary identifier everywhere.
3. One tap from any product to a WhatsApp quote.
4. Fast on mid-range phones over mobile data.
5. Never state facts the catalog does not contain.

## Accessibility & Inclusion
Spanish-language UI, respect reduced-motion, sufficient contrast on white.
