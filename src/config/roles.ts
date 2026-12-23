import type { UserRole } from "@/types/auth";

export interface RoleDefinition {
  id: UserRole;
  label: string;
  shortLabel: string;
  portalTitle: string;
  portalSubtitle: string;
  securityNote: string;
  dashboardPath: string;
  loginPath: string;
  badgeClasses: string;
  accentHex: string;
  accessTier: "Internal — Executive" | "Internal — Academic" | "Internal — Operations" | "Internal — Finance" | "External — Guardian" | "External — Learner";
  responsibilities: string[];
}

export const ROLE_DEFINITIONS: Record<UserRole, RoleDefinition> = {
  principal: {
    id: "principal",
    label: "Principal / Super Admin",
    shortLabel: "Principal",
    portalTitle: "Principal & Administration Portal",
    portalSubtitle: "Centralized governance across academics, finance, operations, users, and future platform modules.",
    securityNote: "Highest privilege tier. All role assignments and administrative actions will be server-audited in Phase 2.",
    dashboardPath: "/principal/dashboard",
    loginPath: "/login/principal",
    badgeClasses: "bg-slate-900 text-white border-slate-800",
    accentHex: "#0F2942",
    accessTier: "Internal — Executive",
    responsibilities: [
      "Full access across all school management modules",
      "Manage user accounts, status, and role assignments",
      "Oversee staff, students, admissions, and financial records",
      "Exclusive access to future AI Agent Centre & Automation Centre",
    ],
  },
  teacher: {
    id: "teacher",
    label: "Teacher",
    shortLabel: "Teacher",
    portalTitle: "Faculty & Teaching Portal",
    portalSubtitle: "Manage assigned classes, attendance, homework, assessments, and authorized parent communication.",
    securityNote: "Scoped strictly to assigned classes and academic tools. Financial and HR records are restricted.",
    dashboardPath: "/teacher/dashboard",
    loginPath: "/login/teacher",
    badgeClasses: "bg-teal-50 text-teal-800 border-teal-200",
    accentHex: "#0D9488",
    accessTier: "Internal — Academic",
    responsibilities: [
      "View assigned classes, subjects, and teaching timetable",
      "Track attendance and publish homework assignments",
      "Record examination marks and academic reports",
      "Communicate with parents via authorized channels",
    ],
  },
  office: {
    id: "office",
    label: "Office / Administrative Staff",
    shortLabel: "Office Staff",
    portalTitle: "Front Office & Operations Portal",
    portalSubtitle: "Coordinate admission enquiries, student registrations, front desk schedules, and school documents.",
    securityNote: "Access is limited to administrative operations, admissions, and authorized student records.",
    dashboardPath: "/office/dashboard",
    loginPath: "/login/office",
    badgeClasses: "bg-sky-50 text-sky-800 border-sky-200",
    accentHex: "#0284C7",
    accessTier: "Internal — Operations",
    responsibilities: [
      "Process admission enquiries and pending applications",
      "Maintain student registration records and documents",
      "Manage front desk appointments and visitor logs",
      "Assist with routine administrative communication",
    ],
  },
  accountant: {
    id: "accountant",
    label: "Accountant / Finance Staff",
    shortLabel: "Accountant",
    portalTitle: "Accounts & Finance Portal",
    portalSubtitle: "Oversee fee structures, payment verification, outstanding dues, expenses, and financial reporting.",
    securityNote: "Access is confined to financial records. Unrestricted academic and HR modules are blocked.",
    dashboardPath: "/accountant/dashboard",
    loginPath: "/login/accountant",
    badgeClasses: "bg-amber-50 text-amber-800 border-amber-200",
    accentHex: "#B45309",
    accessTier: "Internal — Finance",
    responsibilities: [
      "Manage student fee records and payment verification",
      "Monitor outstanding and overdue fee balances",
      "Track authorized school expense records",
      "Prepare periodic financial summaries and reports",
    ],
  },
  parent: {
    id: "parent",
    label: "Parent / Guardian",
    shortLabel: "Parent",
    portalTitle: "Parent & Family Portal",
    portalSubtitle: "Follow your linked children's attendance, homework, examination results, fee status, and school notices.",
    securityNote: "External user account. Strictly scoped to your linked children — administrative modules are inaccessible.",
    dashboardPath: "/parent/dashboard",
    loginPath: "/login/parent",
    badgeClasses: "bg-indigo-50 text-indigo-800 border-indigo-200",
    accentHex: "#4338CA",
    accessTier: "External — Guardian",
    responsibilities: [
      "Switch between multiple linked child profiles",
      "Review attendance, academic progress, and results",
      "Monitor homework and fee payment status",
      "Submit leave requests and PTM appointments",
    ],
  },
  student: {
    id: "student",
    label: "Student",
    shortLabel: "Student",
    portalTitle: "Student Learning Portal",
    portalSubtitle: "View your class timetable, homework, examination schedules, results, attendance, and resources.",
    securityNote: "External learner account. Strictly limited to your own academic information.",
    dashboardPath: "/student/dashboard",
    loginPath: "/login/student",
    badgeClasses: "bg-emerald-50 text-emerald-800 border-emerald-200",
    accentHex: "#047857",
    accessTier: "External — Learner",
    responsibilities: [
      "View personal profile and daily class timetable",
      "Track homework, exams, and published results",
      "Monitor personal attendance record",
      "Access announcements and learning resources",
    ],
  },
};

export function isValidRole(value: string): value is UserRole {
  return Object.prototype.hasOwnProperty.call(ROLE_DEFINITIONS, value);
}
