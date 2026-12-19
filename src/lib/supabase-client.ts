import { createClient, type AuthChangeEvent, type Session, type SupabaseClient } from '@supabase/supabase-js';
import { withBase } from './url';

export const PRODUCT_BUCKET = 'product-images';
const LOGIN_GUARD_KEY = 'redd_admin_login_guard';
const MAX_LOGIN_FAILS = 5;
const LOGIN_LOCK_MS = 30_000;

const supabaseUrl = (import.meta.env.PUBLIC_SUPABASE_URL ?? '').trim();
const supabaseKey = (
  import.meta.env.PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
  import.meta.env.PUBLIC_SUPABASE_ANON_KEY ??
  ''
).trim();

const configured = Boolean(supabaseUrl && supabaseKey);

let cachedClient: SupabaseClient | null = null;

export function isSupabaseConfigured(): boolean {
  return configured;
}

export function getSupabase(): SupabaseClient {
  if (!configured) {
    throw new Error(
      'Supabase no está configurado. Define PUBLIC_SUPABASE_URL y PUBLIC_SUPABASE_PUBLISHABLE_KEY.',
    );
  }
  if (!cachedClient) {
    cachedClient = createClient(supabaseUrl, supabaseKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
      },
    });
  }
  return cachedClient;
}

export interface AdminSessionUser {
  id: string;
  email: string;
  role: string;
  isAdmin: boolean;
}

interface LoginGuardState {
  fails: number;
  lockUntil: number;
}

function readLoginGuard(): LoginGuardState {
  if (typeof window === 'undefined') return { fails: 0, lockUntil: 0 };
  try {
    const raw = sessionStorage.getItem(LOGIN_GUARD_KEY);
    if (!raw) return { fails: 0, lockUntil: 0 };
    const parsed = JSON.parse(raw) as Partial<LoginGuardState>;
    return {
      fails: typeof parsed.fails === 'number' && parsed.fails > 0 ? Math.floor(parsed.fails) : 0,
      lockUntil: typeof parsed.lockUntil === 'number' && parsed.lockUntil > 0 ? parsed.lockUntil : 0,
    };
  } catch {
    return { fails: 0, lockUntil: 0 };
  }
}

function writeLoginGuard(state: LoginGuardState): void {
  if (typeof window === 'undefined') return;
  try {
    if (state.fails <= 0 && state.lockUntil <= 0) {
      sessionStorage.removeItem(LOGIN_GUARD_KEY);
    } else {
      sessionStorage.setItem(LOGIN_GUARD_KEY, JSON.stringify(state));
    }
  } catch {
    // ignore storage errors
  }
}

export function getAdminUserFromSession(session: Session | null): AdminSessionUser | null {
  const user = session?.user;
  if (!user) return null;
  const role =
    typeof user.app_metadata?.role === 'string'
      ? user.app_metadata.role
      : '';
  return {
    id: user.id,
    email: user.email ?? '',
    role,
    isAdmin: role === 'admin',
  };
}

export async function getAdminUser(): Promise<AdminSessionUser | null> {
  if (!configured) return null;
  const supabase = getSupabase();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;
  const role =
    typeof data.user.app_metadata?.role === 'string'
      ? data.user.app_metadata.role
      : '';
  return {
    id: data.user.id,
    email: data.user.email ?? '',
    role,
    isAdmin: role === 'admin',
  };
}

export function onAdminAuthChange(
  callback: (event: AuthChangeEvent, user: AdminSessionUser | null) => void,
): () => void {
  if (!configured) return () => {};
  const { data } = getSupabase().auth.onAuthStateChange((event, session) => {
    callback(event, getAdminUserFromSession(session));
  });
  return () => {
    data.subscription.unsubscribe();
  };
}

export type AdminSignInResult =
  | { status: 'signed_in'; user: AdminSessionUser }
  | { status: 'error'; message: string };

export async function adminSignIn(
  email: string,
  password: string,
): Promise<AdminSignInResult> {
  if (!configured) {
    return { status: 'error', message: 'Servicio de inicio de sesión no disponible.' };
  }

  const now = Date.now();
  const guard = readLoginGuard();
  if (guard.lockUntil > now) {
    const secs = Math.max(1, Math.ceil((guard.lockUntil - now) / 1000));
    return {
      status: 'error',
      message: `Demasiados intentos fallidos. Espera ${secs}s para volver a intentarlo.`,
    };
  }

  const recordFail = () => {
    const nextFails = guard.fails + 1;
    if (nextFails >= MAX_LOGIN_FAILS) {
      writeLoginGuard({ fails: 0, lockUntil: Date.now() + LOGIN_LOCK_MS });
    } else {
      writeLoginGuard({ fails: nextFails, lockUntil: 0 });
    }
  };

  const supabase = getSupabase();
  const { error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });
  if (error) {
    recordFail();
    return { status: 'error', message: 'Correo o contraseña incorrectos.' };
  }

  const user = await getAdminUser();
  if (!user) {
    recordFail();
    return { status: 'error', message: 'No se pudo verificar la sesión.' };
  }
  if (!user.isAdmin) {
    await supabase.auth.signOut();
    recordFail();
    return {
      status: 'error',
      message: 'No tienes permisos de administrador.',
    };
  }

  writeLoginGuard({ fails: 0, lockUntil: 0 });
  return { status: 'signed_in', user };
}

export async function adminSignOut(): Promise<void> {
  if (!configured) return;
  const supabase = getSupabase();
  await supabase.auth.signOut();
}

export function resolveProductMediaUrl(path: string): string {
  const clean = (path ?? '').trim();
  if (!clean) return '';

  // Permitir únicamente imágenes base64 seguras (webp/jpeg/png) para el modo local
  if (/^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/=]+$/i.test(clean)) {
    return clean;
  }

  // Bloquear esquemas peligrosos o data URLs de otros tipos
  if (/^(javascript|vbscript|data|file|blob):/i.test(clean)) {
    return '';
  }

  if (clean.startsWith('https://')) {
    return clean;
  }

  if (clean.startsWith('http://')) {
    if (import.meta.env.DEV && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//i.test(clean)) {
      return clean;
    }
    return '';
  }

  if (clean.startsWith('//')) {
    return '';
  }

  if (clean.includes('..')) {
    return '';
  }

  if (clean.startsWith('/')) {
    return withBase(clean);
  }

  if (!configured) return '';
  if (/^[a-z][a-z0-9+.-]*:/i.test(clean)) return '';

  const { data } = getSupabase().storage.from(PRODUCT_BUCKET).getPublicUrl(clean);
  return data.publicUrl;
}

export async function uploadProductMedia(
  path: string,
  file: Blob,
  contentType: string,
): Promise<{ path: string; url: string }> {
  const supabase = getSupabase();
  const { data, error } = await supabase.storage
    .from(PRODUCT_BUCKET)
    .upload(path, file, {
      upsert: true,
      contentType,
      cacheControl: '3600',
    });
  if (error || !data) {
    throw new Error('No se pudo subir la imagen.');
  }
  return {
    path: data.path,
    url: resolveProductMediaUrl(data.path),
  };
}
