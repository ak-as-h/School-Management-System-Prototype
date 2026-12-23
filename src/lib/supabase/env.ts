/**
 * Centralized Supabase environment configuration.
 *
 * Uses Supabase's current Publishable Key (sb_publishable_...) with an optional
 * fallback to legacy NEXT_PUBLIC_SUPABASE_ANON_KEY.
 * Server-only secret/service keys are NEVER exposed to browser code.
 */

export function getSupabaseUrl(): string | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  return url ? url : null;
}

export function getSupabasePublishableKey(): string | null {
  const key = (
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  )?.trim();
  return key ? key : null;
}

export function isSupabaseConfigured(): boolean {
  return Boolean(getSupabaseUrl() && getSupabasePublishableKey());
}

/** Server-only secret key reader. Throws if accidentally imported in browser code. */
export function getSupabaseSecretKey(): string | null {
  if (typeof window !== "undefined") {
    throw new Error("SUPABASE_SECRET_KEY must never be accessed in browser code.");
  }
  const key = (
    process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY
  )?.trim();
  return key ? key : null;
}
