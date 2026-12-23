import { createSupabaseBrowserClient } from "./client";
import { mapDbProfileToUser, type ProfileDbRow } from "./profile-mapper";
import type { UserProfile } from "@/types/auth";

export const SCHOOL_DOCUMENTS_BUCKET = "school-documents";

/**
 * Typed browser-side Supabase data helpers (all subject to Postgres RLS).
 * Ready for gradual migration of module contexts off localStorage once the
 * remote schema (supabase/migrations/20261223000001_initial_schema.sql) is applied.
 */

export async function listProfilesFromSupabase(): Promise<UserProfile[]> {
  const supabase = createSupabaseBrowserClient();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("profiles")
    .select(
      "id, employee_or_student_id, full_name, email, phone, role, status, department, designation, grade_section, avatar_initials, hr_authorized, credential_reset_required, credential_reset_requested_at, last_login_at, notes, created_at"
    )
    .order("created_at", { ascending: false });

  if (error || !data) {
    throw new Error(error?.message ?? "Failed to fetch profiles.");
  }

  return (data as ProfileDbRow[]).map((row) => mapDbProfileToUser(row));
}

export async function listTableRows<T>(
  table:
    | "academic_years"
    | "academic_terms"
    | "class_sections"
    | "subjects"
    | "subject_assignments"
    | "students"
    | "timetable_slots"
    | "lesson_plans"
    | "assignments"
    | "assignment_submissions"
    | "examinations"
    | "exam_schedules"
    | "exam_marks"
    | "attendance_records"
    | "attendance_corrections"
    | "attendance_policy_settings"
    | "whatsapp_notification_events"
    | "admission_enquiries"
    | "follow_ups"
    | "admission_applications"
    | "admission_documents"
    | "visitors"
    | "appointments"
    | "school_information"
    | "notifications"
    | "ai_agents"
    | "ai_agent_executions",
  limit = 500
): Promise<T[]> {
  const supabase = createSupabaseBrowserClient();
  if (!supabase) return [];

  const { data, error } = await supabase.from(table).select("*").limit(limit);
  if (error) {
    throw new Error(`Supabase query failed on ${table}: ${error.message}`);
  }
  return (data ?? []) as T[];
}

/**
 * Uploads a private student/admission document into the private `school-documents`
 * bucket (upsert requires SELECT + INSERT + UPDATE storage RLS policies).
 */
export async function uploadPrivateSchoolDocument(
  path: string,
  file: File
): Promise<{ path: string }> {
  const supabase = createSupabaseBrowserClient();
  if (!supabase) {
    throw new Error("Supabase is not configured.");
  }

  const { data, error } = await supabase.storage
    .from(SCHOOL_DOCUMENTS_BUCKET)
    .upload(path, file, {
      upsert: true,
      contentType: file.type || undefined,
    });

  if (error || !data) {
    throw new Error(error?.message ?? "Failed to upload document.");
  }
  return { path: data.path };
}

/** Generates a short-lived signed URL for an authorized private document. */
export async function createPrivateDocumentSignedUrl(
  path: string,
  expiresInSeconds = 300
): Promise<string> {
  const supabase = createSupabaseBrowserClient();
  if (!supabase) {
    throw new Error("Supabase is not configured.");
  }

  const { data, error } = await supabase.storage
    .from(SCHOOL_DOCUMENTS_BUCKET)
    .createSignedUrl(path, expiresInSeconds);

  if (error || !data?.signedUrl) {
    throw new Error(error?.message ?? "Failed to generate signed document URL.");
  }
  return data.signedUrl;
}
