"use client";

// Estado guardado en el navegador (localStorage), compartido entre componentes.
// Se usa para favoritos y para la demo. Con Supabase, la demo pasa a la base de datos.
import { useCallback, useSyncExternalStore } from "react";
import type { PlanId, Product, Store } from "./types";

const listeners = new Map<string, Set<() => void>>();
const cache = new Map<string, { raw: string | null; value: unknown }>();

function read<T>(key: string, fallback: T): T {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(key);
  } catch {
    // localStorage bloqueado (modo privado, etc.)
  }
  const hit = cache.get(key);
  if (hit && hit.raw === raw) return hit.value as T;
  let value: T = fallback;
  if (raw != null) {
    try {
      value = JSON.parse(raw) as T;
    } catch {
      value = fallback;
    }
  }
  cache.set(key, { raw, value });
  return value;
}

function write<T>(key: string, value: T) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Sin espacio o bloqueado: el cambio vive solo en memoria.
    cache.set(key, { raw: JSON.stringify(value), value });
  }
  listeners.get(key)?.forEach((fn) => fn());
}

function subscribe(key: string, fn: () => void) {
  if (!listeners.has(key)) listeners.set(key, new Set());
  listeners.get(key)!.add(fn);
  const onStorage = (e: StorageEvent) => e.key === key && fn();
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.get(key)!.delete(fn);
    window.removeEventListener("storage", onStorage);
  };
}

export function useLocalState<T>(key: string, fallback: T) {
  const value = useSyncExternalStore(
    useCallback((fn) => subscribe(key, fn), [key]),
    () => read(key, fallback),
    () => fallback,
  );
  const set = useCallback(
    (next: T | ((prev: T) => T)) => {
      const prev = read(key, fallback);
      write(key, typeof next === "function" ? (next as (p: T) => T)(prev) : next);
    },
    [key, fallback],
  );
  return [value, set] as const;
}

/** true después de cargar en el navegador (evita parpadeos con datos locales). */
export function useHydrated() {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
}

// ---- Claves y valores iniciales (constantes para que la referencia no cambie) ----

const EMPTY_IDS: string[] = [];
const NO_SESSION: Session = null;
const EMPTY_PRODUCTS: Product[] = [];
const EMPTY_STORE_PATCH: Partial<Store> = {};
const EMPTY_STATUS: Record<string, string> = {};
const EMPTY_COUNTS: Record<string, number> = {};

export type Session = { role: "merchant" | "admin"; storeId?: string } | null;

export const useFavorites = () => useLocalState("vt:favorites", EMPTY_IDS);
export const useFollowed = () => useLocalState("vt:followed", EMPTY_IDS);
export const useSession = () => useLocalState<Session>("vt:session", NO_SESSION);
/** Productos subidos por el comerciante de prueba. */
export const useDemoProducts = () => useLocalState("vt:demo-products", EMPTY_PRODUCTS);
/** Cambios en la tienda del comerciante de prueba. */
export const useDemoStorePatch = () => useLocalState("vt:demo-store", EMPTY_STORE_PATCH);
/** Cambios de estado hechos por el administrador de prueba (id → estado). */
export const useAdminStoreStatus = () => useLocalState("vt:admin-stores", EMPTY_STATUS);
export const useAdminProductStatus = () => useLocalState("vt:admin-products", EMPTY_STATUS);
/** Clics en "Contactar por WhatsApp" (producto → cantidad), para estadísticas de la demo. */
export const useContactClicks = () => useLocalState("vt:contacts", EMPTY_COUNTS);

/** Solicitudes de registro de comerciantes enviadas desde /register. */
export type RegisterRequest = {
  id: string;
  storeName: string;
  storeNameZh: string;
  contactName: string;
  city: string;
  whatsapp: string;
  category: string;
  plan: PlanId;
  createdAt: string;
};
const NO_REQUESTS: RegisterRequest[] = [];
export const useRegisterRequests = () => useLocalState("vt:register-requests", NO_REQUESTS);

/** Plan que el comerciante de prueba pidió cambiar. */
export const usePlanRequest = () => useLocalState<PlanId | null>("vt:plan-request", null);
