export type AttendanceStatus = "present" | "absent" | "late" | "excused";

export interface AttendanceRecord {
  /** Deterministic unique ID: `${studentId}|${classSectionId}|${date}` */
  id: string;
  studentId: string;
  classSectionId: string;
  academicYearId: string;
  date: string; // YYYY-MM-DD
  status: AttendanceStatus;
  remarks?: string;
  isDraft: boolean;
  markedByUserId: string;
  markedByName: string;
  version: number;
  updatedAt: string;
}

export interface AttendanceCorrectionEntry {
  id: string;
  recordId: string;
  studentId: string;
  studentName: string;
  classSectionId: string;
  date: string;
  previousStatus: AttendanceStatus;
  newStatus: AttendanceStatus;
  reason: string;
  correctedByUserId: string;
  correctedByName: string;
  correctedAt: string;
}

export type WhatsAppMessageStatus =
  | "pending"
  | "queued"
  | "sent"
  | "delivered"
  | "read"
  | "failed";

export type AttendanceNotificationType = "absence" | "late" | "correction";

export interface WhatsAppNotificationEvent {
  id: string;
  /** Unique idempotency key preventing duplicate notifications for the same event. */
  eventKey: string;
  agentId: "zoya";
  type: AttendanceNotificationType;
  studentId: string;
  studentName: string;
  classLabel: string;
  recipientPhone: string;
  date: string;
  attendanceStatus: AttendanceStatus;
  messageBody: string;
  deliveryStatus: WhatsAppMessageStatus;
  attempts: number;
  maxRetries: number;
  lastError?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AttendanceNotificationTemplates {
  absence: string;
  late: string;
  correction: string;
}

export interface AttendancePolicySettings {
  notificationsEnabled: boolean;
  notifyOnAbsence: boolean;
  notifyOnLate: boolean;
  notifyOnCorrection: boolean;
  correctionWindowDays: number;
  lowAttendanceThresholdPct: number;
  maxRetries: number;
  templates: AttendanceNotificationTemplates;
}

export const DEFAULT_ATTENDANCE_SETTINGS: AttendancePolicySettings = {
  notificationsEnabled: true,
  notifyOnAbsence: true,
  notifyOnLate: false,
  notifyOnCorrection: true,
  correctionWindowDays: 3,
  lowAttendanceThresholdPct: 85,
  maxRetries: 3,
  templates: {
    absence:
      "Dear Parent/Guardian, your child [Student Name] of [Class/Section] has been marked absent on [Date]. Please contact the school if you require clarification.",
    late:
      "Dear Parent/Guardian, your child [Student Name] of [Class/Section] has been marked late on [Date].",
    correction:
      "Dear Parent/Guardian, the attendance record for [Student Name] on [Date] has been updated. The corrected status is [Status].",
  },
};

export function isValidAttendanceDate(dateStr: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

/**
 * Attendance percentage calculation rule:
 * Excused absences do NOT inflate absence counts or reduce attendance %.
 * Present and Late both count as attended days in the numerator.
 */
export function calculateAttendanceMetrics(records: AttendanceRecord[]) {
  const committed = records.filter((r) => !r.isDraft);
  const present = committed.filter((r) => r.status === "present").length;
  const absent = committed.filter((r) => r.status === "absent").length;
  const late = committed.filter((r) => r.status === "late").length;
  const excused = committed.filter((r) => r.status === "excused").length;
  const countable = present + absent + late;
  const percentage =
    countable > 0 ? Math.round(((present + late) / countable) * 1000) / 10 : null;

  return { total: committed.length, present, absent, late, excused, countable, percentage };
}
