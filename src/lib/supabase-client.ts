import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { withBase } from './url';

export const PRODUCT_BUCKET = 'product-images';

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
      'Supabase no está configurado. Define PUBLIC_SUPABASE_URL y PUBLIC_SUPABASE_PUBLISHABLE_KEY en .env.',
    );
  }
  if (!cachedClient) {
    cachedClient = createClient(supabaseUrl, supabaseKey);
  }
  return cachedClient;
}

export interface AdminSessionUser {
  id: string;
  email: string;
  role: string;
  isAdmin: boolean;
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

export type AdminSignInResult =
  | { status: 'signed_in'; user: AdminSessionUser }
  | { status: 'error'; message: string };

export async function adminSignIn(
  email: string,
  password: string,
): Promise<AdminSignInResult> {
  if (!configured) {
    return { status: 'error', message: 'Supabase aún no está conectado.' };
  }
  const supabase = getSupabase();
  const { error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });
  if (error) {
    return { status: 'error', message: error.message || 'Correo o contraseña incorrectos.' };
  }
  const user = await getAdminUser();
  if (!user) {
    return { status: 'error', message: 'No se pudo verificar la sesión.' };
  }
  if (!user.isAdmin) {
    await supabase.auth.signOut();
    return {
      status: 'error',
      message:
        'Tu usuario no tiene rol de administrador (app_metadata.role = "admin"). Revisa SUPABASE_SETUP.md.',
    };
  }
  return { status: 'signed_in', user };
}

export async function adminSignOut(): Promise<void> {
  if (!configured) return;
  const supabase = getSupabase();
  await supabase.auth.signOut();
}

export function resolveProductMediaUrl(path: string): string {
  if (!path) return '';
  if (
    path.startsWith('http://') ||
    path.startsWith('https://') ||
    path.startsWith('data:')
  ) {
    return path;
  }
  if (path.startsWith('/')) {
    return withBase(path);
  }
  if (!configured) return path;
  const { data } = getSupabase().storage.from(PRODUCT_BUCKET).getPublicUrl(path);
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
    throw new Error(error?.message || 'No se pudo subir la imagen a Supabase Storage.');
  }
  return {
    path: data.path,
    url: resolveProductMediaUrl(data.path),
  };
}
