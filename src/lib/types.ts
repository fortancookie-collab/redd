import type { Locale } from "@/config/site";

// Texto traducido a los 4 idiomas de la web.
export type Localized = Record<Locale, string>;

export type PlanId = "basic" | "pro" | "premium";

export type Category = {
  slug: string;
  name: Localized;
  icon: string; // nombre de ícono de lucide-react
};

export type Store = {
  id: string;
  slug: string;
  name: string;
  nameZh: string;
  city: Localized;
  province: string;
  /** WhatsApp con código de país, solo dígitos (ej. 51987654321). Es el único medio de contacto. */
  whatsapp: string;
  logo: string;
  banner: string;
  description: Localized;
  plan: PlanId;
  verified: boolean;
  status: "pending" | "active" | "suspended";
  followers: number;
  yearsInBusiness: number;
  responseTime: Localized;
  categories: string[];
  joinedAt: string;
};

export type Product = {
  id: string;
  storeId: string;
  title: Localized;
  description: Localized;
  category: string;
  images: string[];
  priceMin: number; // soles (PEN), precio referencial
  priceMax: number; // soles (PEN)
  moq: number; // pedido mínimo
  unit: Localized;
  tags: string[];
  featured: boolean;
  status: "pending" | "approved" | "rejected";
  views: number;
  contacts: number;
  createdAt: string;
};

export type Plan = {
  id: PlanId;
  pricePen: number;
  maxProducts: number | null; // null = ilimitado
  featuredSlots: number;
  highlight: boolean;
};
