import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = (
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) ||
  (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined)
);

const PLACEHOLDER_URL = 'https://your-project-id.supabase.co';
const PLACEHOLDER_KEY = 'your-supabase-anon-key';

function isSecretKey(key: string | undefined): boolean {
  if (!key) return false;
  const trimmed = key.trim();
  if (trimmed.startsWith('sb_secret_')) return true;
  const parts = trimmed.split('.');
  if (parts.length === 3) {
    try {
      const normalized = parts[1].replace(/-/g, '+').replace(/_/g, '/');
      const decoded = atob(normalized);
      if (decoded.includes('"role":"service_role"') || decoded.includes('"role": "service_role"')) {
        return true;
      }
    } catch {
      return false;
    }
  }
  return false;
}

export const isSupabaseSecretKeyBlocked = isSecretKey(supabaseAnonKey);

if (isSupabaseSecretKeyBlocked) {
  console.error(
    '[Security] A Supabase secret/service_role key was detected in VITE_SUPABASE_ANON_KEY. ' +
      'Secret keys must NEVER be used in browser code. Replace it with your Publishable (anon) key and rotate the exposed secret key.'
  );
}

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseAnonKey &&
    supabaseUrl.trim() !== '' &&
    supabaseAnonKey.trim() !== '' &&
    supabaseUrl !== PLACEHOLDER_URL &&
    supabaseAnonKey !== PLACEHOLDER_KEY &&
    !isSupabaseSecretKeyBlocked
);

export const supabase = createClient(
  isSupabaseConfigured && supabaseUrl ? supabaseUrl : PLACEHOLDER_URL,
  isSupabaseConfigured && supabaseAnonKey ? supabaseAnonKey : PLACEHOLDER_KEY,
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  }
);

const ALLOWED_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);
const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5MB

/**
 * Uploads an item or claim photo to the `item-photos` Supabase Storage bucket
 * and returns its public URL.
 */
export async function uploadItemPhoto(file: File, folder: string): Promise<string> {
  if (!isSupabaseConfigured) {
    throw new Error('Supabase is not configured. Please set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.');
  }

  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    throw new Error('Unsupported file type. Please upload a JPEG, PNG, WebP, or GIF image.');
  }

  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    throw new Error('File size exceeds the 5MB limit.');
  }

  const sanitizedFolder = folder.replace(/^\/+|\/+$/g, '').replace(/[^a-zA-Z0-9/_-]/g, '-');
  const rawExtension = file.name.split('.').pop()?.toLowerCase() ?? 'jpg';
  const safeExtension = rawExtension.replace(/[^a-z0-9]/g, '') || 'jpg';
  const uniqueName = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}.${safeExtension}`;
  const filePath = sanitizedFolder ? `${sanitizedFolder}/${uniqueName}` : uniqueName;

  const { data, error } = await supabase.storage
    .from('item-photos')
    .upload(filePath, file, {
      cacheControl: '3600',
      contentType: file.type,
      upsert: false,
    });

  if (error) {
    throw new Error(`Photo upload failed: ${error.message}`);
  }

  const { data: publicUrlData } = supabase.storage
    .from('item-photos')
    .getPublicUrl(data.path);

  return publicUrlData.publicUrl;
}
