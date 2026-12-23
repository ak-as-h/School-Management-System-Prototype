import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import {
  getSupabasePublishableKey,
  getSupabaseSecretKey,
  getSupabaseUrl,
} from "./env";

/**
 * Server Supabase client for Server Components, Server Actions, and Route Handlers.
 * Follows Next.js 16 async cookies() API and @supabase/ssr cookie adapter.
 * Returns null when env vars are not yet configured.
 */
export async function createSupabaseServerClient() {
  const url = getSupabaseUrl();
  const key = getSupabasePublishableKey();
  if (!url || !key) return null;

  const cookieStore = await cookies();

  return createServerClient(url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          );
        } catch {
          // Called from a Server Component where setting cookies is disallowed;
          // src/proxy.ts handles session cookie refresh for page navigations.
        }
      },
    },
  });
}

/**
 * Privileged server-only Supabase admin client (bypasses RLS).
 * Restrict strictly to trusted server routes/jobs (e.g., Principal provisioning auth users).
 * NEVER expose this client or its key to browser code.
 */
export function createSupabaseAdminClient() {
  if (typeof window !== "undefined") {
    throw new Error("Admin Supabase client cannot be used in browser code.");
  }
  const url = getSupabaseUrl();
  const secretKey = getSupabaseSecretKey();
  if (!url || !secretKey) return null;

  return createClient(url, secretKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
