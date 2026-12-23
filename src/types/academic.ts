export type StudentStatus =
  | "active"
  | "inactive"
  | "transferred"
  | "graduated"
  | "pending";

export interface StudentDocument {
  id: string;
  category:
    | "photograph"
    | "birth_certificate"
    | "previous_records"
    | "transfer_certificate"
    | "other";
  title: string;
  fileName: string;
  uploadedAt: string;
  verified: boolean;
  uploadedBy: string;
}

export interface StudentAcademicHistoryEntry {
  academicYearLabel: string;
  classSectionLabel: string;
  status: "Promoted" | "Current" | "Transferred" | "Admitted";
  note: string;
  recordedAt: string;
}

export interface StudentActivityLog {
  id: string;
  timestamp: string;
  actorName: string;
  action: string;
  details: string;
}

export interface StudentRecord {
  id: string;
  studentId: string;
  admissionNumber: string;
  fullName: string;
  dob: string;
  gender: "Male" | "Female" | "Other";
  bloodGroup?: string;
  address: string;
  phone?: string;
  email?: string;
  avatarInitials: string;
  admissionDate: string;
  academicYearId: string;
  classSectionId: string;
  rollNumber: string;
  previousSchool?: string;
  status: StudentStatus;
  guardianName: string;
  guardianRelationship: string;
  guardianPhone: string;
  guardianEmail: string;
  guardianAddress: string;
  emergencyContact: string;
  linkedUserId?: string;
  documents: StudentDocument[];
  academicHistory: StudentAcademicHistoryEntry[];
  activityLog: StudentActivityLog[];
}

export interface AcademicTerm {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
}

export interface AcademicYear {
  id: string;
  label: string;
  startDate: string;
  endDate: string;
  isActive: boolean;
  terms: AcademicTerm[];
}

export interface ClassSection {
  id: string;
  academicYearId: string;
  grade: string;
  section: string;
  room: string;
  classTeacherId: string;
  capacity: number;
}

export interface SubjectRecord {
  id: string;
  academicYearId: string;
  code: string;
  name: string;
  description: string;
  isActive: boolean;
  classSectionIds: string[];
  /** Map of classSectionId -> teacher userId */
  teacherAssignments: Record<string, string>;
}

export type WeekDay = "Monday" | "Tuesday" | "Wednesday" | "Thursday" | "Friday" | "Saturday";

export interface PeriodTiming {
  index: number;
  label: string;
  startTime: string;
  endTime: string;
  isBreak?: boolean;
}

export interface TimetableSlot {
  id: string;
  academicYearId: string;
  classSectionId: string;
  day: WeekDay;
  periodIndex: number;
  subjectId: string;
  teacherId: string;
  room: string;
}

export interface LessonPlan {
  id: string;
  academicYearId: string;
  classSectionId: string;
  subjectId: string;
  teacherId: string;
  syllabusUnit: string;
  topic: string;
  objectives: string;
  resources: string;
  plannedDate: string;
  status: "planned" | "in_progress" | "completed";
  completedDate?: string;
}

export interface AssignmentSubmission {
  studentId: string;
  status: "pending" | "submitted" | "reviewed" | "overdue";
  submittedAt?: string;
  marks?: number;
  maxMarks?: number;
  feedback?: string;
}

export interface AssignmentRecord {
  id: string;
  academicYearId: string;
  classSectionId: string;
  subjectId: string;
  teacherId: string;
  title: string;
  description: string;
  attachmentName?: string;
  assignedDate: string;
  dueDate: string;
  maxMarks: number;
  status: "active" | "cancelled";
  submissions: AssignmentSubmission[];
}

export type ExamResultWorkflowStatus = "draft" | "submitted" | "approved" | "published";

export interface ExamScheduleItem {
  id: string;
  classSectionId: string;
  subjectId: string;
  examDate: string;
  startTime: string;
  durationMinutes: number;
  room: string;
  maxMarks: number;
  passingMarks: number;
}

export interface MarksEntry {
  studentId: string;
  subjectId: string;
  classSectionId: string;
  obtainedMarks: number;
  status: ExamResultWorkflowStatus;
  updatedBy: string;
  updatedAt: string;
}

export interface ExaminationRecord {
  id: string;
  name: string;
  examType: "Unit Test" | "Mid-Term" | "Final" | "Practical";
  academicYearId: string;
  termId: string;
  startDate: string;
  endDate: string;
  schedules: ExamScheduleItem[];
  marks: MarksEntry[];
  resultStatus: ExamResultWorkflowStatus;
  publishedAt?: string;
  publishedBy?: string;
}
