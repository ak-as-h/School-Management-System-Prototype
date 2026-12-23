export type AdmissionStage =
  | "new_enquiry"
  | "contact_pending"
  | "contacted"
  | "follow_up_required"
  | "interested"
  | "application_initiated"
  | "application_submitted"
  | "under_review"
  | "documents_pending"
  | "approved"
  | "rejected"
  | "admission_completed";

export const ADMISSION_STAGES: readonly { id: AdmissionStage; label: string }[] = [
  { id: "new_enquiry", label: "New Enquiry" },
  { id: "contact_pending", label: "Contact Pending" },
  { id: "contacted", label: "Contacted" },
  { id: "follow_up_required", label: "Follow-up Required" },
  { id: "interested", label: "Interested" },
  { id: "application_initiated", label: "Application Initiated" },
  { id: "application_submitted", label: "Application Submitted" },
  { id: "under_review", label: "Under Review" },
  { id: "documents_pending", label: "Documents Pending" },
  { id: "approved", label: "Approved" },
  { id: "rejected", label: "Rejected" },
  { id: "admission_completed", label: "Admission Completed" },
] as const;

export function getStageLabel(stage: AdmissionStage): string {
  return ADMISSION_STAGES.find((s) => s.id === stage)?.label ?? stage;
}

export type EnquirySource =
  | "phone_call"
  | "whatsapp"
  | "website"
  | "walk_in"
  | "referral"
  | "school_event"
  | "other";

export const ENQUIRY_SOURCES: readonly { id: EnquirySource; label: string }[] = [
  { id: "phone_call", label: "Phone Call" },
  { id: "whatsapp", label: "WhatsApp" },
  { id: "website", label: "Website" },
  { id: "walk_in", label: "Walk-in" },
  { id: "referral", label: "Referral" },
  { id: "school_event", label: "School Event" },
  { id: "other", label: "Other" },
] as const;

export interface EnquiryAuditEntry {
  id: string;
  timestamp: string;
  actorName: string;
  action: string;
  details: string;
}

export interface AdmissionEnquiry {
  id: string;
  enquiryCode: string;
  parentName: string;
  phone: string;
  email: string;
  relationship: string;
  studentName: string;
  dob: string;
  gender: "Male" | "Female" | "Other";
  currentSchool?: string;
  applyingAcademicYearId: string;
  applyingGrade: string;
  remarks?: string;
  source: EnquirySource;
  enquiryDate: string;
  preferredContact: "Phone" | "WhatsApp" | "Email";
  assignedStaffId: string;
  notes?: string;
  stage: AdmissionStage;
  nextFollowUpDate?: string;
  linkedApplicationId?: string;
  registeredStudentId?: string;
  auditHistory: EnquiryAuditEntry[];
}

export type FollowUpOutcome =
  | "interested"
  | "requested_info"
  | "call_back_later"
  | "no_response"
  | "not_interested"
  | "application_started"
  | "admission_confirmed";

export interface FollowUpRecord {
  id: string;
  enquiryId: string;
  scheduledDate: string;
  assignedStaffId: string;
  status: "pending" | "completed";
  outcome?: FollowUpOutcome;
  notes: string;
  completedAt?: string;
}

export type AdmissionDocCategory =
  | "birth_certificate"
  | "previous_records"
  | "transfer_certificate"
  | "photograph"
  | "address_proof"
  | "other";

export type AdmissionDocStatus =
  | "not_uploaded"
  | "uploaded"
  | "under_verification"
  | "verified"
  | "rejected";

export interface AdmissionDocument {
  id: string;
  category: AdmissionDocCategory;
  title: string;
  fileName?: string;
  status: AdmissionDocStatus;
  remarks?: string;
  updatedAt: string;
}

export interface AdmissionApplication {
  id: string;
  applicationRef: string;
  enquiryId: string;
  studentName: string;
  dob: string;
  gender: "Male" | "Female" | "Other";
  parentName: string;
  relationship: string;
  phone: string;
  email: string;
  address: string;
  previousSchool?: string;
  applyingAcademicYearId: string;
  applyingGrade: string;
  submittedAt: string;
  status:
    | "application_initiated"
    | "application_submitted"
    | "under_review"
    | "documents_pending"
    | "approved"
    | "rejected"
    | "admission_completed";
  reviewNotes?: string;
  rejectionReason?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  registeredStudentId?: string;
  documents: AdmissionDocument[];
  history: EnquiryAuditEntry[];
}

export type VisitorType =
  | "parent"
  | "prospective_parent"
  | "student"
  | "vendor"
  | "staff_visitor"
  | "other";

export interface VisitorRecord {
  id: string;
  badgeNo: string;
  name: string;
  phone: string;
  type: VisitorType;
  purpose: string;
  personToMeet: string;
  date: string;
  checkInTime: string;
  checkOutTime?: string;
  remarks?: string;
}

export type AppointmentStatus =
  | "scheduled"
  | "confirmed"
  | "completed"
  | "cancelled"
  | "missed";

export interface AppointmentRecord {
  id: string;
  visitorName: string;
  phone: string;
  date: string;
  time: string; // HH:MM
  staffId: string;
  department: string;
  purpose: string;
  status: AppointmentStatus;
  notes?: string;
}

export interface SchoolInformation {
  schoolName: string;
  phone: string;
  email: string;
  address: string;
  workingHours: string;
  admissionOverview: string;
  departmentContacts: { department: string; contact: string }[];
  faqs: { question: string; answer: string }[];
}

export interface AdmissionCommsEvent {
  id: string;
  eventKey: string;
  agentId: "zoya";
  type:
    | "enquiry_acknowledgement"
    | "application_acknowledgement"
    | "missing_document_reminder"
    | "status_update"
    | "appointment_confirmation"
    | "follow_up_reminder";
  recipientPhone: string;
  referenceCode: string;
  summary: string;
  status: "awaiting_template_approval";
  createdAt: string;
}
