/// <reference types="astro/client" />

import type { CatalogProduct } from './lib/store';

interface ImportMetaEnv {
  readonly PUBLIC_SUPABASE_URL?: string;
  readonly PUBLIC_SUPABASE_PUBLISHABLE_KEY?: string;
  readonly PUBLIC_SUPABASE_ANON_KEY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

declare global {
  interface Window {
    __REDD: {
      WA: string;
      heroData?: { code: string; name: string; specs: string[] }[];
      CAT_ID?: string;
      SEED?: CatalogProduct[];
      PRODUCTS?: CatalogProduct[];
    };
  }
}

export {};
