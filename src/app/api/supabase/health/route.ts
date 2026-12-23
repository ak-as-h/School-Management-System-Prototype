import { NextResponse } from "next/server";
import { getSupabasePublishableKey, getSupabaseUrl } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/**
 * Honest Supabase connectivity health endpoint.
 * Never returns API keys, secret keys, or database passwords.
 */
export async function GET() {
  const url = getSupabaseUrl();
  const key = getSupabasePublishableKey();

  if (!url || !key) {
    return NextResponse.json(
      {
        configured: false,
        connected: false,
        url: url ?? null,
        message:
          "Supabase publishable key is not configured in .env.local yet. App remains in local preview mode.",
      },
      { status: 200 }
    );
  }

  try {
    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      return NextResponse.json(
        { configured: false, connected: false, url, message: "Client unavailable." },
        { status: 503 }
      );
    }

    const { error } = await supabase.auth.getUser();
    // AuthSessionMissingError is expected when unauthenticated — it still proves Supabase responded.
    const isReachable =
      !error ||
      error.name === "AuthSessionMissingError" ||
      error.message.toLowerCase().includes("session missing");

    return NextResponse.json(
      {
        configured: true,
        connected: isReachable,
        url,
        message: isReachable
          ? "Supabase project reachable and SSR client configured."
          : `Supabase responded with error: ${error.message}`,
      },
      { status: isReachable ? 200 : 502 }
    );
  } catch (err) {
    return NextResponse.json(
      {
        configured: true,
        connected: false,
        url,
        message:
          err instanceof Error
            ? err.message
            : "Failed to reach Supabase endpoint.",
      },
      { status: 502 }
    );
  }
}
