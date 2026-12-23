import type { AuthCredentials, AuthResult } from "@/lib/auth-adapter";
import type { UserProfile } from "@/types/auth";
import { createSupabaseBrowserClient } from "./client";
import { mapDbProfileToUser, type ProfileDbRow } from "./profile-mapper";

async function loadProfileWithLinks(userId: string): Promise<UserProfile | null> {
  const supabase = createSupabaseBrowserClient();
  if (!supabase) return null;

  const { data: row, error } = await supabase
    .from("profiles")
    .select(
      "id, employee_or_student_id, full_name, email, phone, role, status, department, designation, grade_section, avatar_initials, hr_authorized, credential_reset_required, credential_reset_requested_at, last_login_at, notes, created_at"
    )
    .eq("id", userId)
    .maybeSingle();

  if (error || !row) return null;

  const profileRow = row as ProfileDbRow;
  let linkedStudentIds: string[] | undefined;
  let linkedParentIds: string[] | undefined;

  if (profileRow.role === "parent") {
    const { data: links } = await supabase
      .from("parent_student_links")
      .select("student_id")
      .eq("parent_id", userId);
    linkedStudentIds = (links ?? []).map((l) => l.student_id as string);
  } else if (profileRow.role === "student") {
    const { data: studentRow } = await supabase
      .from("students")
      .select("id")
      .eq("linked_user_id", userId)
      .maybeSingle();
    if (studentRow?.id) {
      const { data: links } = await supabase
        .from("parent_student_links")
        .select("parent_id")
        .eq("student_id", studentRow.id as string);
      linkedParentIds = (links ?? []).map((l) => l.parent_id as string);
    }
  }

  return mapDbProfileToUser(profileRow, { linkedStudentIds, linkedParentIds });
}

export async function signInWithSupabase(
  credentials: AuthCredentials
): Promise<AuthResult> {
  const supabase = createSupabaseBrowserClient();
  if (!supabase) {
    return {
      success: false,
      error: "Supabase is not configured. Add your project keys to .env.local.",
    };
  }

  const email = credentials.email.trim().toLowerCase();
  const password = credentials.password;

  if (!email || !password) {
    return {
      success: false,
      error: "Please enter both your school email address and password.",
    };
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error || !data.user) {
    return {
      success: false,
      error: error?.message ?? "Invalid email or password.",
    };
  }

  const profile = await loadProfileWithLinks(data.user.id);
  if (!profile) {
    await supabase.auth.signOut();
    return {
      success: false,
      error:
        "No matching school profile was found for this account. Contact the Principal's office.",
    };
  }

  if (profile.role !== credentials.expectedRole) {
    await supabase.auth.signOut();
    return {
      success: false,
      error: `This account is not authorized for the ${credentials.expectedRole} portal. Please use your assigned role login page.`,
    };
  }

  if (profile.status !== "active") {
    await supabase.auth.signOut();
    return {
      success: false,
      error:
        profile.status === "inactive"
          ? "This account has been deactivated by the Principal."
          : "This account is pending activation.",
    };
  }

  // Best-effort last login timestamp update (never blocks sign-in on failure)
  void supabase
    .from("profiles")
    .update({ last_login_at: new Date().toISOString() })
    .eq("id", profile.id);

  return {
    success: true,
    user: profile,
    session: {
      userId: profile.id,
      role: profile.role,
      authenticatedAt: new Date().toISOString(),
      authMode: "supabase",
    },
  };
}

export async function fetchCurrentSupabaseProfile(): Promise<UserProfile | null> {
  const supabase = createSupabaseBrowserClient();
  if (!supabase) return null;

  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;

  const profile = await loadProfileWithLinks(data.user.id);
  if (!profile || profile.status !== "active") return null;
  return profile;
}

export async function signOutFromSupabase(): Promise<void> {
  const supabase = createSupabaseBrowserClient();
  if (!supabase) return;
  await supabase.auth.signOut();
}
