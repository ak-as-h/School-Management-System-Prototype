import type { UserRole } from "./auth";

export type Permission =
  // Principal / System Administration
  | "system:full_access"
  | "users:view"
  | "users:manage"
  | "roles:assign"
  | "approvals:manage"
  | "hr:manage"
  | "audit_logs:view"
  | "integrations:view"
  | "settings:manage"
  // AI / Automation Centres
  | "ai_agents:view_centre"
  | "ai_agents:configure"
  | "ai_agents:access_assigned"
  | "automation:view_centre"
  | "automation:configure"
  // Students & Academics
  | "students:view_all"
  | "students:view_assigned"
  | "students:manage_registration"
  | "academics:view_all"
  | "academics:manage_assigned"
  | "attendance:view_all"
  | "attendance:manage_assigned"
  | "homework:manage_assigned"
  | "exams:view_all"
  | "exams:manage_assigned"
  | "reports:academic_view"
  // Office / Front Desk / Admissions
  | "admissions:manage"
  | "front_desk:manage"
  | "visitors:manage"
  | "documents:manage"
  // Finance
  | "finance:view_overview"
  | "fees:manage"
  | "payments:manage"
  | "outstanding_fees:manage"
  | "expenses:manage"
  | "reports:financial_view"
  // Communications
  | "communications:school_wide"
  | "communications:authorized_parents"
  | "communications:admin"
  // Parent Scoped
  | "parent:view_linked_children"
  | "parent:view_child_attendance"
  | "parent:view_child_academics"
  | "parent:view_child_homework"
  | "parent:view_child_exams"
  | "parent:view_child_fees"
  | "parent:submit_requests"
  | "parent:view_announcements"
  | "parent:communicate_staff"
  // Student Scoped
  | "student:view_self_profile"
  | "student:view_timetable"
  | "student:view_homework"
  | "student:view_exams"
  | "student:view_results"
  | "student:view_attendance"
  | "student:view_resources"
  | "student:view_announcements";

export interface RouteAccessRule {
  pathPrefix: string;
  allowedRoles: UserRole[];
  requiredPermissions: Permission[];
  label: string;
}
