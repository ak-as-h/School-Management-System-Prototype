import { createBrowserClient } from "@supabase/ssr";
import { getSupabasePublishableKey, getSupabaseUrl } from "./env";

/**
 * Browser Supabase client for Client Components.
 * Uses only the public URL and publishable key (RLS enforced on every query).
 * Returns null if Supabase env vars have not been configured yet so preview mode stays intact.
 */
export function createSupabaseBrowserClient() {
  const url = getSupabaseUrl();
  const key = getSupabasePublishableKey();
  if (!url || !key) return null;

  return createBrowserClient(url, key);
}
