import { NextRequest } from "next/server";
import { SEED_USERS } from "@/data/seed-users";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { mapDbProfileToUser, type ProfileDbRow } from "@/lib/supabase/profile-mapper";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { UserProfile } from "@/types/auth";

export interface ServerAuthResult {
  authenticated: boolean;
  user: UserProfile | null;
  error?: string;
}

/**
 * Server-side identity resolution boundary for API routes.
 *
 * SECURITY MODEL:
 * - When Supabase is configured: strictly verifies the authenticated Supabase
 *   Auth session cookie via `supabase.auth.getUser()` and loads the authoritative
 *   role/status/hrAuthorized values from `public.profiles`. Never trusts
 *   client-supplied role headers or `x-preview-user-id` in Supabase mode.
 * - When Supabase keys are NOT yet configured (local preview mode): resolves
 *   `x-preview-user-id` against SEED_USERS so preview workflows keep working.
 */
export async function resolveServerUser(req: NextRequest): Promise<ServerAuthResult> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      return {
        authenticated: false,
        user: null,
        error: "Authentication service unavailable.",
      };
    }

    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) {
      return {
        authenticated: false,
        user: null,
        error: "Authentication required. Please sign in.",
      };
    }

    const { data: row, error: profileError } = await supabase
      .from("profiles")
      .select(
        "id, employee_or_student_id, full_name, email, phone, role, status, department, designation, grade_section, avatar_initials, hr_authorized, credential_reset_required, credential_reset_requested_at, last_login_at, notes, created_at"
      )
      .eq("id", data.user.id)
      .maybeSingle();

    if (profileError || !row) {
      return {
        authenticated: false,
        user: null,
        error: "Authenticated user has no school profile.",
      };
    }

    const profile = mapDbProfileToUser(row as ProfileDbRow);
    if (profile.status !== "active") {
      return {
        authenticated: false,
        user: null,
        error: "Account is inactive or pending verification.",
      };
    }

    return { authenticated: true, user: profile };
  }

  // Honest local preview fallback ONLY when Supabase is not yet configured.
  const userId = req.headers.get("x-preview-user-id")?.trim();
  if (!userId) {
    return {
      authenticated: false,
      user: null,
      error: "Authentication required. Missing verified session identity.",
    };
  }

  const matched = SEED_USERS.find((u) => u.id === userId);
  if (!matched) {
    return {
      authenticated: false,
      user: null,
      error: "Invalid session user identity.",
    };
  }

  if (matched.status !== "active") {
    return {
      authenticated: false,
      user: null,
      error: "Account is inactive or pending verification.",
    };
  }

  return { authenticated: true, user: matched };
}
