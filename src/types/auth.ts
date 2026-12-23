export type UserRole =
  | "principal"
  | "teacher"
  | "office"
  | "accountant"
  | "parent"
  | "student";

export const ALL_ROLES: readonly UserRole[] = [
  "principal",
  "teacher",
  "office",
  "accountant",
  "parent",
  "student",
] as const;

export type AccountStatus = "active" | "inactive" | "pending";

export interface UserProfile {
  id: string;
  employeeOrStudentId: string;
  fullName: string;
  email: string;
  phone: string;
  role: UserRole;
  status: AccountStatus;
  department?: string;
  designation?: string;
  gradeSection?: string;
  avatarInitials: string;
  createdAt: string;
  lastLoginAt: string | null;
  credentialResetRequired?: boolean;
  credentialResetRequestedAt?: string | null;
  /** Student IDs linked to a parent account (supports multiple children per parent). */
  linkedStudentIds?: string[];
  /** Parent/guardian IDs linked to a student account. */
  linkedParentIds?: string[];
  /** Assigned classes for teachers (e.g., ["Grade 8-A", "Grade 9-B"]). */
  assignedClasses?: string[];
  /** Assigned subjects for teachers. */
  assignedSubjects?: string[];
  /** Grants an Office Staff account access to HR-scoped Amy agent operations. */
  hrAuthorized?: boolean;
  notes?: string;
}

export interface AuthSession {
  userId: string;
  role: UserRole;
  authenticatedAt: string;
  /**
   * Honest auth mode marker:
   * - "supabase": verified by Supabase Auth HTTP-only cookies & public.profiles.
   * - "frontend-preview": local demo session used only when Supabase keys are unset.
   */
  authMode: "frontend-preview" | "supabase";
}

export interface SchoolNotification {
  id: string;
  title: string;
  message: string;
  timestamp: string;
  category: "academic" | "finance" | "admin" | "system" | "communication";
  read: boolean;
  roles: UserRole[];
}
