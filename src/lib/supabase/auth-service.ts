import { SEED_USERS } from "@/data/seed-users";
import type { AuthCredentials, AuthResult } from "@/lib/auth-adapter";
import type { UserProfile } from "@/types/auth";
import { createSupabaseBrowserClient } from "./client";
import { mapDbProfileToUser, type ProfileDbRow } from "./profile-mapper";

export interface SupabaseProfileBundle {
  profile: UserProfile;
  linkedChildProfiles: UserProfile[];
}

interface StudentJoinRow {
  id: string;
  student_code: string;
  full_name: string;
  phone: string | null;
  email: string | null;
  roll_number: string | null;
  avatar_initials: string | null;
  class_sections: { grade: string; section: string } | { grade: string; section: string }[] | null;
}

function resolveCanonicalStudentId(studentCode: string, fallbackUuid: string): string {
  const seedMatch = SEED_USERS.find(
    (u) => u.role === "student" && u.employeeOrStudentId === studentCode
  );
  return seedMatch?.id ?? fallbackUuid;
}

function buildChildUserProfile(row: StudentJoinRow): UserProfile {
  const seedMatch = SEED_USERS.find(
    (u) => u.role === "student" && u.employeeOrStudentId === row.student_code
  );
  const cls = Array.isArray(row.class_sections)
    ? row.class_sections[0]
    : row.class_sections;
  const gradeSection = cls ? `${cls.grade}-${cls.section}` : seedMatch?.gradeSection;
  return {
    id: seedMatch?.id ?? row.id,
    employeeOrStudentId: row.student_code,
    fullName: row.full_name,
    email: row.email ?? seedMatch?.email ?? "",
    phone: row.phone ?? seedMatch?.phone ?? "",
    role: "student",
    status: "active",
    gradeSection,
    designation: row.roll_number ? `Roll No. ${row.roll_number}` : seedMatch?.designation,
    avatarInitials:
      row.avatar_initials ||
      seedMatch?.avatarInitials ||
      row.full_name
        .split(" ")
        .map((w) => w[0])
        .join("")
        .slice(0, 2)
        .toUpperCase(),
    createdAt: seedMatch?.createdAt ?? new Date().toISOString(),
    lastLoginAt: null,
  };
}

async function loadProfileWithLinks(userId: string): Promise<SupabaseProfileBundle | null> {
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
  let linkedChildProfiles: UserProfile[] = [];

  if (profileRow.role === "parent") {
    // Strictly RLS-scoped: Postgres returns ONLY children linked to this parent.
    const { data: studentRows } = await supabase
      .from("students")
      .select(
        "id, student_code, full_name, phone, email, roll_number, avatar_initials, class_sections(grade, section)"
      )
      .order("student_code", { ascending: true });

    const rows = (studentRows ?? []) as unknown as StudentJoinRow[];
    linkedChildProfiles = rows.map(buildChildUserProfile);
    linkedStudentIds = rows.map((r) => resolveCanonicalStudentId(r.student_code, r.id));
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

  const mapped = mapDbProfileToUser(profileRow, { linkedStudentIds, linkedParentIds });

  // Populate teacher's assigned classes/subjects for dashboard views until DB CRUD cutover
  if (profileRow.role === "teacher") {
    const seedTeacher = SEED_USERS.find(
      (u) => u.role === "teacher" && u.employeeOrStudentId === profileRow.employee_or_student_id
    );
    if (seedTeacher) {
      mapped.assignedClasses = seedTeacher.assignedClasses;
      mapped.assignedSubjects = seedTeacher.assignedSubjects;
    }
  }

  return { profile: mapped, linkedChildProfiles };
}

export async function signInWithSupabase(
  credentials: AuthCredentials
): Promise<AuthResult & { linkedChildProfiles?: UserProfile[] }> {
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

  const bundle = await loadProfileWithLinks(data.user.id);
  if (!bundle) {
    await supabase.auth.signOut();
    return {
      success: false,
      error:
        "No matching school profile was found for this account. Contact the Principal's office.",
    };
  }

  const { profile, linkedChildProfiles } = bundle;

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

  void supabase
    .from("profiles")
    .update({ last_login_at: new Date().toISOString() })
    .eq("id", profile.id);

  return {
    success: true,
    user: profile,
    linkedChildProfiles,
    session: {
      userId: profile.id,
      role: profile.role,
      authenticatedAt: new Date().toISOString(),
      authMode: "supabase",
    },
  };
}

export async function fetchCurrentSupabaseBundle(): Promise<SupabaseProfileBundle | null> {
  const supabase = createSupabaseBrowserClient();
  if (!supabase) return null;

  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;

  const bundle = await loadProfileWithLinks(data.user.id);
  if (!bundle || bundle.profile.status !== "active") return null;
  return bundle;
}

export async function signOutFromSupabase(): Promise<void> {
  const supabase = createSupabaseBrowserClient();
  if (!supabase) return;
  await supabase.auth.signOut();
}
