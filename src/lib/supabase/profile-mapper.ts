import type { AccountStatus, UserProfile, UserRole } from "@/types/auth";
import { getInitials } from "@/lib/utils";

export interface ProfileDbRow {
  id: string;
  employee_or_student_id: string;
  full_name: string;
  email: string;
  phone: string;
  role: UserRole;
  status: AccountStatus;
  department: string | null;
  designation: string | null;
  grade_section: string | null;
  avatar_initials: string;
  hr_authorized: boolean;
  credential_reset_required: boolean;
  credential_reset_requested_at: string | null;
  last_login_at: string | null;
  notes: string | null;
  created_at: string;
}

export function mapDbProfileToUser(
  row: ProfileDbRow,
  opts?: { linkedStudentIds?: string[]; linkedParentIds?: string[] }
): UserProfile {
  return {
    id: row.id,
    employeeOrStudentId: row.employee_or_student_id,
    fullName: row.full_name,
    email: row.email,
    phone: row.phone,
    role: row.role,
    status: row.status,
    department: row.department ?? undefined,
    designation: row.designation ?? undefined,
    gradeSection: row.grade_section ?? undefined,
    avatarInitials: row.avatar_initials || getInitials(row.full_name),
    createdAt: row.created_at,
    lastLoginAt: row.last_login_at,
    credentialResetRequired: row.credential_reset_required,
    credentialResetRequestedAt: row.credential_reset_requested_at,
    hrAuthorized: row.role === "office" ? row.hr_authorized : undefined,
    notes: row.notes ?? undefined,
    linkedStudentIds: opts?.linkedStudentIds,
    linkedParentIds: opts?.linkedParentIds,
  };
}
