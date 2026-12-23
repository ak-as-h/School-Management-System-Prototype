"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useAuth } from "@/context/auth-context";
import { useAcademic } from "@/context/academic-context";
import { readStorage, writeStorage } from "@/lib/storage";
import { isValidRecipientPhone } from "@/lib/whatsapp-adapter";
import { isValidAttendanceDate } from "@/types/attendance";
import type {
  AdmissionApplication,
  AdmissionCommsEvent,
  AdmissionDocStatus,
  AdmissionEnquiry,
  AdmissionStage,
  AppointmentRecord,
  AppointmentStatus,
  FollowUpOutcome,
  FollowUpRecord,
  SchoolInformation,
  VisitorRecord,
} from "@/types/admissions";

const KEYS = {
  ENQUIRIES: "oakridge_sms_v1_adm_enquiries",
  FOLLOWUPS: "oakridge_sms_v1_adm_followups",
  APPLICATIONS: "oakridge_sms_v1_adm_applications",
  VISITORS: "oakridge_sms_v1_adm_visitors",
  APPOINTMENTS: "oakridge_sms_v1_adm_appointments",
  SCHOOL_INFO: "oakridge_sms_v1_adm_school_info",
  COMMS: "oakridge_sms_v1_adm_comms",
} as const;

export const ADM_TODAY = "2026-12-23";

const SEED_ENQUIRIES: AdmissionEnquiry[] = [
  {
    id: "enq-1",
    enquiryCode: "ENQ-2026-2104",
    parentName: "S. Krishnan",
    phone: "+91 98450 71001",
    email: "s.krishnan@example.com",
    relationship: "Father",
    studentName: "Diya Krishnan",
    dob: "2019-04-12",
    gender: "Female",
    applyingAcademicYearId: "ay-2026-27",
    applyingGrade: "Grade 5",
    source: "walk_in",
    enquiryDate: "2026-12-21",
    preferredContact: "Phone",
    assignedStaffId: "usr-office-01",
    notes: "Requested campus tour and Grade 5 transport info.",
    stage: "follow_up_required",
    nextFollowUpDate: "2026-12-23",
    auditHistory: [
      { id: "ea-1", timestamp: "2026-12-21T10:15:00Z", actorName: "Ramesh Nair", action: "CREATED", details: "Walk-in enquiry registered." },
    ],
  },
  {
    id: "enq-2",
    enquiryCode: "ENQ-2026-2105",
    parentName: "A. Malhotra",
    phone: "+91 98450 71002",
    email: "a.malhotra@example.com",
    relationship: "Mother",
    studentName: "Kabir Malhotra",
    dob: "2012-11-05",
    gender: "Male",
    currentSchool: "Silver Oak Academy",
    applyingAcademicYearId: "ay-2026-27",
    applyingGrade: "Grade 8",
    source: "phone_call",
    enquiryDate: "2026-12-18",
    preferredContact: "WhatsApp",
    assignedStaffId: "usr-office-01",
    stage: "approved",
    linkedApplicationId: "app-1",
    auditHistory: [
      { id: "ea-2", timestamp: "2026-12-18T11:00:00Z", actorName: "Ramesh Nair", action: "CREATED", details: "Phone enquiry logged." },
      { id: "ea-3", timestamp: "2026-12-22T14:20:00Z", actorName: "Dr. Kavita Menon", action: "APPROVED", details: "Application APP-2026-3081 approved." },
    ],
  },
  {
    id: "enq-3",
    enquiryCode: "ENQ-2026-2106",
    parentName: "R. Joshi",
    phone: "+91 98450 71003",
    email: "r.joshi@example.com",
    relationship: "Father",
    studentName: "Meghna Joshi",
    dob: "2011-07-19",
    gender: "Female",
    applyingAcademicYearId: "ay-2026-27",
    applyingGrade: "Grade 9",
    source: "website",
    enquiryDate: "2026-12-19",
    preferredContact: "Email",
    assignedStaffId: "usr-office-hr-01",
    stage: "documents_pending",
    linkedApplicationId: "app-2",
    nextFollowUpDate: "2026-12-24",
    auditHistory: [
      { id: "ea-4", timestamp: "2026-12-19T09:30:00Z", actorName: "Ramesh Nair", action: "CREATED", details: "Website enquiry captured." },
    ],
  },
  {
    id: "enq-4",
    enquiryCode: "ENQ-2026-2107",
    parentName: "V. Rao",
    phone: "+91 98450 71004",
    email: "v.rao@example.com",
    relationship: "Father",
    studentName: "Ishaan Rao",
    dob: "2010-02-11",
    gender: "Male",
    applyingAcademicYearId: "ay-2026-27",
    applyingGrade: "Grade 10",
    source: "referral",
    enquiryDate: "2026-12-22",
    preferredContact: "Phone",
    assignedStaffId: "usr-office-01",
    stage: "new_enquiry",
    nextFollowUpDate: "2026-12-22", // intentionally overdue for dashboard alert
    auditHistory: [
      { id: "ea-5", timestamp: "2026-12-22T12:00:00Z", actorName: "Ramesh Nair", action: "CREATED", details: "Referral enquiry registered." },
    ],
  },
];

const SEED_FOLLOWUPS: FollowUpRecord[] = [
  {
    id: "fu-1",
    enquiryId: "enq-1",
    scheduledDate: "2026-12-23",
    assignedStaffId: "usr-office-01",
    status: "pending",
    notes: "Call back to confirm campus tour timing.",
  },
  {
    id: "fu-2",
    enquiryId: "enq-4",
    scheduledDate: "2026-12-22",
    assignedStaffId: "usr-office-01",
    status: "pending",
    notes: "Share Grade 10 admission brochure and seat availability.",
  },
  {
    id: "fu-3",
    enquiryId: "enq-2",
    scheduledDate: "2026-12-19",
    assignedStaffId: "usr-office-01",
    status: "completed",
    outcome: "application_started",
    notes: "Parent confirmed interest and initiated application.",
    completedAt: "2026-12-19T15:00:00Z",
  },
];

const SEED_APPLICATIONS: AdmissionApplication[] = [
  {
    id: "app-1",
    applicationRef: "APP-2026-3081",
    enquiryId: "enq-2",
    studentName: "Kabir Malhotra",
    dob: "2012-11-05",
    gender: "Male",
    parentName: "A. Malhotra",
    relationship: "Mother",
    phone: "+91 98450 71002",
    email: "a.malhotra@example.com",
    address: "24 Ulsoor Lake Rd, Bengaluru",
    previousSchool: "Silver Oak Academy",
    applyingAcademicYearId: "ay-2026-27",
    applyingGrade: "Grade 8",
    submittedAt: "2026-12-20",
    status: "approved",
    reviewedBy: "Dr. Kavita Menon",
    reviewedAt: "2026-12-22",
    reviewNotes: "All documents verified; ready for student registration into Grade 8.",
    documents: [
      { id: "ad-1", category: "birth_certificate", title: "Birth Certificate", fileName: "kabir_birth.pdf", status: "verified", updatedAt: "2026-12-21" },
      { id: "ad-2", category: "previous_records", title: "Grade 7 Report Card", fileName: "kabir_gr7.pdf", status: "verified", updatedAt: "2026-12-21" },
      { id: "ad-3", category: "photograph", title: "Student Photograph", fileName: "kabir_photo.jpg", status: "verified", updatedAt: "2026-12-21" },
    ],
    history: [
      { id: "ah-1", timestamp: "2026-12-20T09:00:00Z", actorName: "Ramesh Nair", action: "SUBMITTED", details: "Application submitted." },
      { id: "ah-2", timestamp: "2026-12-22T14:20:00Z", actorName: "Dr. Kavita Menon", action: "APPROVED", details: "Approved for admission." },
    ],
  },
  {
    id: "app-2",
    applicationRef: "APP-2026-3082",
    enquiryId: "enq-3",
    studentName: "Meghna Joshi",
    dob: "2011-07-19",
    gender: "Female",
    parentName: "R. Joshi",
    relationship: "Father",
    phone: "+91 98450 71003",
    email: "r.joshi@example.com",
    address: "77 Koramangala 1st Block, Bengaluru",
    applyingAcademicYearId: "ay-2026-27",
    applyingGrade: "Grade 9",
    submittedAt: "2026-12-21",
    status: "documents_pending",
    documents: [
      { id: "ad-4", category: "birth_certificate", title: "Birth Certificate", fileName: "meghna_birth.pdf", status: "verified", updatedAt: "2026-12-22" },
      { id: "ad-5", category: "transfer_certificate", title: "Transfer Certificate", status: "not_uploaded", remarks: "Awaiting issue from previous school.", updatedAt: "2026-12-22" },
      { id: "ad-6", category: "address_proof", title: "Address Proof", fileName: "address_bill.pdf", status: "under_verification", updatedAt: "2026-12-22" },
    ],
    history: [
      { id: "ah-3", timestamp: "2026-12-21T11:00:00Z", actorName: "Ramesh Nair", action: "SUBMITTED", details: "Application submitted with pending TC." },
    ],
  },
];

const SEED_VISITORS: VisitorRecord[] = [
  { id: "vis-1", badgeNo: "V-012", name: "Nikhil Bansal", phone: "+91 98450 88012", type: "vendor", purpose: "IT Hardware Inspection", personToMeet: "Admin Desk", date: ADM_TODAY, checkInTime: "09:10" },
  { id: "vis-2", badgeNo: "V-014", name: "Deepa Nair", phone: "+91 98450 88014", type: "prospective_parent", purpose: "Document Verification", personToMeet: "Ramesh Nair", date: ADM_TODAY, checkInTime: "09:45" },
];

const SEED_APPOINTMENTS: AppointmentRecord[] = [
  { id: "apt-1", visitorName: "Mr. Vikram Singh", phone: "+91 98450 91001", date: ADM_TODAY, time: "10:30", staffId: "usr-office-01", department: "Admissions Desk", purpose: "Campus Tour — Grade 5", status: "confirmed" },
  { id: "apt-2", visitorName: "Mr. Suresh Hegde", phone: "+91 98450 91002", date: ADM_TODAY, time: "14:15", staffId: "usr-principal-01", department: "Executive Office", purpose: "Transfer Admission Review", status: "scheduled" },
];

const SEED_SCHOOL_INFO: SchoolInformation = {
  schoolName: "Oakridge International School",
  phone: "+91 80 4123 5500",
  email: "admissions@oakridge.edu",
  address: "42 Academic Avenue, Indiranagar, Bengaluru 560038",
  workingHours: "Mon – Fri: 08:00 AM – 04:00 PM · Sat: 09:00 AM – 01:00 PM",
  admissionOverview: "Admissions for 2026–27 are open subject to section capacity. Required documents: Birth Certificate, Previous Academic Records, Student Photograph, Address Proof, and Transfer Certificate (where applicable).",
  departmentContacts: [
    { department: "Admissions & Front Desk", contact: "admissions@oakridge.edu · Ext 101" },
    { department: "Principal's Office", contact: "principal@oakridge.edu · Ext 100" },
    { department: "Accounts & Fees", contact: "accounts@oakridge.edu · Ext 105" },
  ],
  faqs: [
    { question: "What are the office hours for walk-in enquiries?", answer: "Monday to Friday 08:30 AM – 03:30 PM, and Saturdays 09:00 AM – 12:30 PM." },
    { question: "Is a Transfer Certificate required during initial enquiry?", answer: "No. TC is only required prior to final student registration after approval." },
  ],
};

interface OpResult {
  ok: boolean;
  error?: string;
}

interface AdmissionsContextValue {
  enquiries: AdmissionEnquiry[];
  followUps: FollowUpRecord[];
  applications: AdmissionApplication[];
  visitors: VisitorRecord[];
  appointments: AppointmentRecord[];
  schoolInfo: SchoolInformation;
  commsEvents: AdmissionCommsEvent[];

  findPotentialDuplicates: (phone: string, email: string, studentName: string) => AdmissionEnquiry[];
  createEnquiry: (input: Omit<AdmissionEnquiry, "id" | "enquiryCode" | "auditHistory">, allowDuplicate?: boolean) => OpResult & { duplicateMatches?: AdmissionEnquiry[] };
  updateEnquiryStage: (enquiryId: string, stage: AdmissionStage, note?: string) => OpResult;
  assignEnquiryStaff: (enquiryId: string, staffId: string) => OpResult;

  scheduleFollowUp: (input: Omit<FollowUpRecord, "id" | "status">) => OpResult;
  completeFollowUp: (id: string, outcome: FollowUpOutcome, notes: string) => OpResult;
  rescheduleFollowUp: (id: string, newDate: string) => OpResult;

  initiateApplicationFromEnquiry: (enquiryId: string) => OpResult & { application?: AdmissionApplication };
  updateApplicationDoc: (appId: string, docId: string, patch: { fileName?: string; status: AdmissionDocStatus; remarks?: string }) => OpResult;
  reviewApplication: (appId: string, decision: "approved" | "rejected", notes: string) => OpResult;
  completeAdmissionRegistration: (appId: string, targetClassSectionId: string, studentId: string, admissionNumber: string, rollNumber: string) => OpResult;

  checkInVisitor: (input: Omit<VisitorRecord, "id" | "badgeNo" | "checkOutTime">) => OpResult;
  checkOutVisitor: (id: string) => OpResult;

  createAppointment: (input: Omit<AppointmentRecord, "id" | "status">) => OpResult;
  updateAppointmentStatus: (id: string, status: AppointmentStatus, newDate?: string, newTime?: string) => OpResult;

  updateSchoolInfo: (next: SchoolInformation) => OpResult;
  queueZoyaAdmissionEvent: (params: {
    type: AdmissionCommsEvent["type"];
    recipientPhone: string;
    referenceCode: string;
    summary: string;
  }) => OpResult;
  resetAdmissionsData: () => void;
}

const AdmissionsContext = createContext<AdmissionsContextValue | null>(null);

export function AdmissionsProvider({ children }: { children: React.ReactNode }) {
  const { currentUser } = useAuth();
  const { classSections, students, registerStudent, getClassLabel } = useAcademic();

  const [enquiries, setEnquiries] = useState<AdmissionEnquiry[]>(SEED_ENQUIRIES);
  const [followUps, setFollowUps] = useState<FollowUpRecord[]>(SEED_FOLLOWUPS);
  const [applications, setApplications] = useState<AdmissionApplication[]>(SEED_APPLICATIONS);
  const [visitors, setVisitors] = useState<VisitorRecord[]>(SEED_VISITORS);
  const [appointments, setAppointments] = useState<AppointmentRecord[]>(SEED_APPOINTMENTS);
  const [schoolInfo, setSchoolInfo] = useState<SchoolInformation>(SEED_SCHOOL_INFO);
  const [commsEvents, setCommsEvents] = useState<AdmissionCommsEvent[]>([]);

  useEffect(() => {
    const e = readStorage<AdmissionEnquiry[] | null>(KEYS.ENQUIRIES, null);
    const f = readStorage<FollowUpRecord[] | null>(KEYS.FOLLOWUPS, null);
    const a = readStorage<AdmissionApplication[] | null>(KEYS.APPLICATIONS, null);
    const v = readStorage<VisitorRecord[] | null>(KEYS.VISITORS, null);
    const ap = readStorage<AppointmentRecord[] | null>(KEYS.APPOINTMENTS, null);
    const si = readStorage<SchoolInformation | null>(KEYS.SCHOOL_INFO, null);
    const cm = readStorage<AdmissionCommsEvent[] | null>(KEYS.COMMS, null);
    if (e?.length) setEnquiries(e);
    if (f) setFollowUps(f);
    if (a?.length) setApplications(a);
    if (v) setVisitors(v);
    if (ap) setAppointments(ap);
    if (si) setSchoolInfo(si);
    if (cm) setCommsEvents(cm);
  }, []);

  const actor = currentUser?.fullName ?? "System";
  const canOperate = currentUser?.role === "principal" || currentUser?.role === "office";

  const persistEnquiries = useCallback((next: AdmissionEnquiry[]) => { setEnquiries(next); writeStorage(KEYS.ENQUIRIES, next); }, []);
  const persistFollowUps = useCallback((next: FollowUpRecord[]) => { setFollowUps(next); writeStorage(KEYS.FOLLOWUPS, next); }, []);
  const persistApps = useCallback((next: AdmissionApplication[]) => { setApplications(next); writeStorage(KEYS.APPLICATIONS, next); }, []);
  const persistVisitors = useCallback((next: VisitorRecord[]) => { setVisitors(next); writeStorage(KEYS.VISITORS, next); }, []);
  const persistAppointments = useCallback((next: AppointmentRecord[]) => { setAppointments(next); writeStorage(KEYS.APPOINTMENTS, next); }, []);

  const queueZoyaAdmissionEvent = useCallback(
    (params: { type: AdmissionCommsEvent["type"]; recipientPhone: string; referenceCode: string; summary: string }): OpResult => {
      if (!canOperate) return { ok: false, error: "Unauthorized." };
      const eventKey = `adm|${params.type}|${params.referenceCode}`;
      if (commsEvents.some((c) => c.eventKey === eventKey)) {
        return { ok: false, error: "Duplicate communication event prevented." };
      }
      const evt: AdmissionCommsEvent = {
        id: `ac-${Date.now().toString(36)}`,
        eventKey,
        agentId: "zoya",
        ...params,
        status: "awaiting_template_approval",
        createdAt: new Date().toISOString(),
      };
      const next = [evt, ...commsEvents];
      setCommsEvents(next);
      writeStorage(KEYS.COMMS, next);
      return { ok: true };
    },
    [canOperate, commsEvents]
  );

  const findPotentialDuplicates = useCallback(
    (phone: string, email: string, studentName: string) => {
      const normPhone = phone.replace(/[^\d]/g, "");
      const normEmail = email.trim().toLowerCase();
      const normName = studentName.trim().toLowerCase();
      return enquiries.filter((e) => {
        const pMatch = normPhone.length >= 8 && e.phone.replace(/[^\d]/g, "") === normPhone;
        const eMatch = normEmail && e.email.toLowerCase() === normEmail;
        const nMatch = normName && e.studentName.toLowerCase() === normName;
        return (pMatch && nMatch) || (eMatch && nMatch) || pMatch;
      });
    },
    [enquiries]
  );

  const createEnquiry = useCallback(
    (input: Omit<AdmissionEnquiry, "id" | "enquiryCode" | "auditHistory">, allowDuplicate = false) => {
      if (!canOperate) return { ok: false, error: "Only Principal or Office Staff can register enquiries." };
      if (!input.parentName.trim() || !input.studentName.trim() || !input.applyingGrade.trim()) {
        return { ok: false, error: "Parent name, prospective student name, and applying class are required." };
      }
      if (!isValidRecipientPhone(input.phone)) {
        return { ok: false, error: "Please enter a valid phone number (10–15 digits)." };
      }
      if (input.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email.trim())) {
        return { ok: false, error: "Please enter a valid email address." };
      }
      if (input.dob && !isValidAttendanceDate(input.dob)) {
        return { ok: false, error: "Please enter a valid student date of birth (YYYY-MM-DD)." };
      }
      const dupes = findPotentialDuplicates(input.phone, input.email, input.studentName);
      if (dupes.length > 0 && !allowDuplicate) {
        return {
          ok: false,
          error: `Found ${dupes.length} possible duplicate enquiry record(s). Please review before creating.`,
          duplicateMatches: dupes,
        };
      }
      const rec: AdmissionEnquiry = {
        ...input,
        id: `enq-${Date.now().toString(36)}`,
        enquiryCode: `ENQ-2026-${Math.floor(2200 + Math.random() * 700)}`,
        auditHistory: [
          {
            id: `ea-${Date.now().toString(36)}`,
            timestamp: new Date().toISOString(),
            actorName: actor,
            action: "CREATED",
            details: `Enquiry logged via ${input.source.replace("_", " ")}.`,
          },
        ],
      };
      persistEnquiries([rec, ...enquiries]);
      return { ok: true };
    },
    [canOperate, findPotentialDuplicates, actor, enquiries, persistEnquiries]
  );

  const updateEnquiryStage = useCallback(
    (enquiryId: string, stage: AdmissionStage, note = ""): OpResult => {
      if (!canOperate) return { ok: false, error: "Unauthorized." };
      if (stage === "admission_completed") {
        return {
          ok: false,
          error: "Enquiries cannot be marked Admission Completed directly. Complete student registration from an approved application.",
        };
      }
      if (stage === "approved" && currentUser?.role !== "principal") {
        return { ok: false, error: "Only the Principal can approve admissions." };
      }
      const next = enquiries.map((e) =>
        e.id === enquiryId
          ? {
              ...e,
              stage,
              auditHistory: [
                {
                  id: `ea-${Date.now().toString(36)}`,
                  timestamp: new Date().toISOString(),
                  actorName: actor,
                  action: "STAGE_CHANGED",
                  details: `${e.stage} → ${stage}${note ? ` (${note})` : ""}`,
                },
                ...e.auditHistory,
              ],
            }
          : e
      );
      persistEnquiries(next);
      return { ok: true };
    },
    [canOperate, currentUser, actor, enquiries, persistEnquiries]
  );

  const assignEnquiryStaff = useCallback(
    (enquiryId: string, staffId: string): OpResult => {
      if (!canOperate) return { ok: false, error: "Unauthorized." };
      persistEnquiries(enquiries.map((e) => (e.id === enquiryId ? { ...e, assignedStaffId: staffId } : e)));
      return { ok: true };
    },
    [canOperate, enquiries, persistEnquiries]
  );

  const scheduleFollowUp = useCallback(
    (input: Omit<FollowUpRecord, "id" | "status">): OpResult => {
      if (!canOperate) return { ok: false, error: "Unauthorized." };
      const rec: FollowUpRecord = { ...input, id: `fu-${Date.now().toString(36)}`, status: "pending" };
      persistFollowUps([rec, ...followUps]);
      persistEnquiries(
        enquiries.map((e) =>
          e.id === input.enquiryId ? { ...e, nextFollowUpDate: input.scheduledDate } : e
        )
      );
      return { ok: true };
    },
    [canOperate, followUps, enquiries, persistFollowUps, persistEnquiries]
  );

  const completeFollowUp = useCallback(
    (id: string, outcome: FollowUpOutcome, notes: string): OpResult => {
      if (!canOperate) return { ok: false, error: "Unauthorized." };
      persistFollowUps(
        followUps.map((f) =>
          f.id === id
            ? { ...f, status: "completed", outcome, notes, completedAt: new Date().toISOString() }
            : f
        )
      );
      return { ok: true };
    },
    [canOperate, followUps, persistFollowUps]
  );

  const rescheduleFollowUp = useCallback(
    (id: string, newDate: string): OpResult => {
      if (!canOperate) return { ok: false, error: "Unauthorized." };
      persistFollowUps(followUps.map((f) => (f.id === id ? { ...f, scheduledDate: newDate } : f)));
      return { ok: true };
    },
    [canOperate, followUps, persistFollowUps]
  );

  const initiateApplicationFromEnquiry = useCallback(
    (enquiryId: string) => {
      if (!canOperate) return { ok: false, error: "Unauthorized." };
      const enq = enquiries.find((e) => e.id === enquiryId);
      if (!enq) return { ok: false, error: "Enquiry not found." };
      if (enq.linkedApplicationId) {
        return { ok: false, error: "An application already exists for this enquiry." };
      }
      const now = new Date().toISOString();
      const app: AdmissionApplication = {
        id: `app-${Date.now().toString(36)}`,
        applicationRef: `APP-2026-${Math.floor(3100 + Math.random() * 800)}`,
        enquiryId: enq.id,
        studentName: enq.studentName,
        dob: enq.dob,
        gender: enq.gender,
        parentName: enq.parentName,
        relationship: enq.relationship,
        phone: enq.phone,
        email: enq.email,
        address: "To be confirmed",
        previousSchool: enq.currentSchool,
        applyingAcademicYearId: enq.applyingAcademicYearId,
        applyingGrade: enq.applyingGrade,
        submittedAt: now.slice(0, 10),
        status: "application_submitted",
        documents: [
          { id: `d-${Date.now()}-1`, category: "birth_certificate", title: "Birth Certificate", status: "not_uploaded", updatedAt: now.slice(0, 10) },
          { id: `d-${Date.now()}-2`, category: "previous_records", title: "Previous Academic Records", status: "not_uploaded", updatedAt: now.slice(0, 10) },
          { id: `d-${Date.now()}-3`, category: "photograph", title: "Student Photograph", status: "not_uploaded", updatedAt: now.slice(0, 10) },
          { id: `d-${Date.now()}-4`, category: "address_proof", title: "Address Proof", status: "not_uploaded", updatedAt: now.slice(0, 10) },
        ],
        history: [{ id: `ah-${Date.now()}`, timestamp: now, actorName: actor, action: "INITIATED", details: `Created from enquiry ${enq.enquiryCode}.` }],
      };
      persistApps([app, ...applications]);
      persistEnquiries(
        enquiries.map((e) =>
          e.id === enq.id
            ? { ...e, linkedApplicationId: app.id, stage: "application_submitted" }
            : e
        )
      );
      return { ok: true, application: app };
    },
    [canOperate, enquiries, applications, actor, persistApps, persistEnquiries]
  );

  const updateApplicationDoc = useCallback(
    (appId: string, docId: string, patch: { fileName?: string; status: AdmissionDocStatus; remarks?: string }): OpResult => {
      if (!canOperate) return { ok: false, error: "Unauthorized." };
      const now = new Date().toISOString().slice(0, 10);
      persistApps(
        applications.map((a) =>
          a.id === appId
            ? {
                ...a,
                documents: a.documents.map((d) =>
                  d.id === docId ? { ...d, ...patch, updatedAt: now } : d
                ),
              }
            : a
        )
      );
      return { ok: true };
    },
    [canOperate, applications, persistApps]
  );

  const reviewApplication = useCallback(
    (appId: string, decision: "approved" | "rejected", notes: string): OpResult => {
      if (currentUser?.role !== "principal") {
        return { ok: false, error: "Only the Principal is authorized to approve or reject applications. AI agents cannot approve admissions." };
      }
      if (decision === "rejected" && !notes.trim()) {
        return { ok: false, error: "A reason is required when rejecting an application." };
      }
      const app = applications.find((a) => a.id === appId);
      if (!app) return { ok: false, error: "Application not found." };
      if (decision === "approved") {
        const incompleteDoc = app.documents.find((d) => d.status !== "verified");
        if (incompleteDoc) {
          return {
            ok: false,
            error: `Cannot approve: document '${incompleteDoc.title}' is '${incompleteDoc.status.replaceAll("_", " ")}'. All required documents must be verified first.`,
          };
        }
      }
      const now = new Date().toISOString();
      persistApps(
        applications.map((a) =>
          a.id === appId
            ? {
                ...a,
                status: decision,
                reviewedBy: actor,
                reviewedAt: now.slice(0, 10),
                reviewNotes: decision === "approved" ? notes.trim() || "Approved." : a.reviewNotes,
                rejectionReason: decision === "rejected" ? notes.trim() : undefined,
                history: [
                  { id: `ah-${Date.now()}`, timestamp: now, actorName: actor, action: decision.toUpperCase(), details: notes.trim() || decision },
                  ...a.history,
                ],
              }
            : a
        )
      );
      persistEnquiries(
        enquiries.map((e) => (e.id === app.enquiryId ? { ...e, stage: decision } : e))
      );
      return { ok: true };
    },
    [currentUser, applications, enquiries, actor, persistApps, persistEnquiries]
  );

  const completeAdmissionRegistration = useCallback(
    (appId: string, targetClassSectionId: string, studentId: string, admissionNumber: string, rollNumber: string): OpResult => {
      if (!canOperate) return { ok: false, error: "Unauthorized." };
      const app = applications.find((a) => a.id === appId);
      if (!app) return { ok: false, error: "Application not found." };
      if (app.status !== "approved") {
        return { ok: false, error: "Only approved applications can be registered as students." };
      }
      if (app.registeredStudentId) {
        return { ok: false, error: "A student record is already linked to this application (duplicate prevented)." };
      }
      const cls = classSections.find((c) => c.id === targetClassSectionId);
      if (!cls) {
        return { ok: false, error: "Selected class/section is unavailable for the applying academic year." };
      }
      if (cls.academicYearId !== app.applyingAcademicYearId) {
        return { ok: false, error: "Target class/section does not belong to the application's academic year." };
      }
      if (!studentId.trim() || !admissionNumber.trim() || !rollNumber.trim()) {
        return { ok: false, error: "Student ID, Admission Number, and Roll Number are all required." };
      }
      const unverifiedDoc = app.documents.find((d) => d.status !== "verified");
      if (unverifiedDoc) {
        return { ok: false, error: `Cannot register student: document '${unverifiedDoc.title}' is not yet verified.` };
      }
      const enrolled = students.filter(
        (s) => s.classSectionId === cls.id && s.status !== "transferred"
      ).length;
      if (enrolled >= cls.capacity) {
        return {
          ok: false,
          error: `${getClassLabel(cls.id)} is at full capacity (${enrolled}/${cls.capacity}). Resolve capacity before registration.`,
        };
      }

      // Reuse Phase 4 registerStudent directly — NO parallel student database!
      const regRes = registerStudent({
        studentId: studentId.trim(),
        admissionNumber: admissionNumber.trim(),
        fullName: app.studentName,
        dob: app.dob,
        gender: app.gender,
        address: app.address,
        admissionDate: ADM_TODAY,
        academicYearId: cls.academicYearId,
        classSectionId: cls.id,
        rollNumber: rollNumber.trim(),
        previousSchool: app.previousSchool,
        status: "active",
        guardianName: app.parentName,
        guardianRelationship: app.relationship,
        guardianPhone: app.phone,
        guardianEmail: app.email,
        guardianAddress: app.address,
        emergencyContact: app.phone,
      });

      if (!regRes.ok) return regRes;

      const now = new Date().toISOString();
      persistApps(
        applications.map((a) =>
          a.id === app.id
            ? {
                ...a,
                status: "admission_completed",
                registeredStudentId: studentId.trim(),
                history: [
                  {
                    id: `ah-${Date.now()}`,
                    timestamp: now,
                    actorName: actor,
                    action: "REGISTERED",
                    details: `Registered into Student Management as ${studentId.trim()} (${getClassLabel(cls.id)}).`,
                  },
                  ...a.history,
                ],
              }
            : a
        )
      );
      persistEnquiries(
        enquiries.map((e) =>
          e.id === app.enquiryId
            ? {
                ...e,
                stage: "admission_completed",
                registeredStudentId: studentId.trim(),
                auditHistory: [
                  {
                    id: `ea-${Date.now()}`,
                    timestamp: now,
                    actorName: actor,
                    action: "ADMISSION_COMPLETED",
                    details: `Linked to official student record ${studentId.trim()}.`,
                  },
                  ...e.auditHistory,
                ],
              }
            : e
        )
      );
      return { ok: true };
    },
    [canOperate, applications, classSections, students, getClassLabel, registerStudent, enquiries, actor, persistApps, persistEnquiries]
  );

  const checkInVisitor = useCallback(
    (input: Omit<VisitorRecord, "id" | "badgeNo" | "checkOutTime">): OpResult => {
      if (!canOperate) return { ok: false, error: "Unauthorized." };
      if (!input.name.trim() || !input.purpose.trim()) {
        return { ok: false, error: "Visitor name and purpose of visit are required." };
      }
      if (!isValidRecipientPhone(input.phone)) {
        return { ok: false, error: "Please enter a valid visitor phone number (10–15 digits)." };
      }
      const normPhone = input.phone.replace(/[^\d]/g, "");
      const alreadyInside = visitors.find(
        (v) => !v.checkOutTime && v.phone.replace(/[^\d]/g, "") === normPhone
      );
      if (alreadyInside) {
        return { ok: false, error: `Duplicate check-in blocked: ${alreadyInside.name} (${alreadyInside.badgeNo}) is already checked in.` };
      }
      const rec: VisitorRecord = {
        ...input,
        id: `vis-${Date.now().toString(36)}`,
        badgeNo: `V-${String(visitors.length + 101)}`,
      };
      persistVisitors([rec, ...visitors]);
      return { ok: true };
    },
    [canOperate, visitors, persistVisitors]
  );

  const checkOutVisitor = useCallback(
    (id: string): OpResult => {
      if (!canOperate) return { ok: false, error: "Unauthorized." };
      const target = visitors.find((v) => v.id === id);
      if (!target) return { ok: false, error: "Visitor record not found." };
      if (target.checkOutTime) return { ok: false, error: "Visitor is already checked out." };
      const nowTime = new Date().toTimeString().slice(0, 5);
      persistVisitors(visitors.map((v) => (v.id === id ? { ...v, checkOutTime: nowTime } : v)));
      return { ok: true };
    },
    [canOperate, visitors, persistVisitors]
  );

  const createAppointment = useCallback(
    (input: Omit<AppointmentRecord, "id" | "status">): OpResult => {
      if (!canOperate) return { ok: false, error: "Unauthorized." };
      if (!input.visitorName.trim() || !input.purpose.trim()) {
        return { ok: false, error: "Visitor name and purpose are required." };
      }
      if (!isValidRecipientPhone(input.phone)) {
        return { ok: false, error: "Please enter a valid phone number." };
      }
      if (!isValidAttendanceDate(input.date) || !/^\d{2}:\d{2}$/.test(input.time)) {
        return { ok: false, error: "Please enter a valid appointment date and time." };
      }
      const conflict = appointments.find(
        (a) =>
          a.status !== "cancelled" &&
          a.date === input.date &&
          a.time === input.time &&
          a.staffId === input.staffId
      );
      if (conflict) {
        return {
          ok: false,
          error: `Scheduling conflict: staff member already has an appointment with ${conflict.visitorName} at ${input.time} on ${input.date}.`,
        };
      }
      persistAppointments([
        { ...input, id: `apt-${Date.now().toString(36)}`, status: "scheduled" },
        ...appointments,
      ]);
      return { ok: true };
    },
    [canOperate, appointments, persistAppointments]
  );

  const updateAppointmentStatus = useCallback(
    (id: string, status: AppointmentStatus, newDate?: string, newTime?: string): OpResult => {
      if (!canOperate) return { ok: false, error: "Unauthorized." };
      const target = appointments.find((a) => a.id === id);
      if (!target) return { ok: false, error: "Appointment not found." };
      const nextDate = newDate ?? target.date;
      const nextTime = newTime ?? target.time;
      if (newDate || newTime) {
        if (!isValidAttendanceDate(nextDate) || !/^\d{2}:\d{2}$/.test(nextTime)) {
          return { ok: false, error: "Invalid rescheduled date or time." };
        }
        const conflict = appointments.find(
          (a) =>
            a.id !== id &&
            a.status !== "cancelled" &&
            a.date === nextDate &&
            a.time === nextTime &&
            a.staffId === target.staffId
        );
        if (conflict) {
          return { ok: false, error: `Conflict: staff member is already booked with ${conflict.visitorName} at ${nextTime} on ${nextDate}.` };
        }
      }
      persistAppointments(
        appointments.map((a) =>
          a.id === id
            ? { ...a, status, date: nextDate, time: nextTime }
            : a
        )
      );
      return { ok: true };
    },
    [canOperate, appointments, persistAppointments]
  );

  const updateSchoolInfo = useCallback(
    (next: SchoolInformation): OpResult => {
      if (currentUser?.role !== "principal") {
        return { ok: false, error: "Only the Principal can modify official school information." };
      }
      if (!next.phone.trim() || !next.email.trim() || !next.workingHours.trim()) {
        return { ok: false, error: "Phone, email, and working hours are required." };
      }
      setSchoolInfo(next);
      writeStorage(KEYS.SCHOOL_INFO, next);
      return { ok: true };
    },
    [currentUser]
  );

  const resetAdmissionsData = useCallback(() => {
    setEnquiries(SEED_ENQUIRIES);
    setFollowUps(SEED_FOLLOWUPS);
    setApplications(SEED_APPLICATIONS);
    setVisitors(SEED_VISITORS);
    setAppointments(SEED_APPOINTMENTS);
    setSchoolInfo(SEED_SCHOOL_INFO);
    setCommsEvents([]);
    Object.values(KEYS).forEach((k) => writeStorage(k, null));
  }, []);

  const value = useMemo<AdmissionsContextValue>(
    () => ({
      enquiries, followUps, applications, visitors, appointments, schoolInfo, commsEvents,
      findPotentialDuplicates, createEnquiry, updateEnquiryStage, assignEnquiryStaff,
      scheduleFollowUp, completeFollowUp, rescheduleFollowUp,
      initiateApplicationFromEnquiry, updateApplicationDoc, reviewApplication, completeAdmissionRegistration,
      checkInVisitor, checkOutVisitor, createAppointment, updateAppointmentStatus,
      updateSchoolInfo, queueZoyaAdmissionEvent, resetAdmissionsData,
    }),
    [
      enquiries, followUps, applications, visitors, appointments, schoolInfo, commsEvents,
      findPotentialDuplicates, createEnquiry, updateEnquiryStage, assignEnquiryStaff,
      scheduleFollowUp, completeFollowUp, rescheduleFollowUp,
      initiateApplicationFromEnquiry, updateApplicationDoc, reviewApplication, completeAdmissionRegistration,
      checkInVisitor, checkOutVisitor, createAppointment, updateAppointmentStatus,
      updateSchoolInfo, queueZoyaAdmissionEvent, resetAdmissionsData,
    ]
  );

  return <AdmissionsContext.Provider value={value}>{children}</AdmissionsContext.Provider>;
}

export function useAdmissions(): AdmissionsContextValue {
  const ctx = useContext(AdmissionsContext);
  if (!ctx) throw new Error("useAdmissions must be used inside AdmissionsProvider.");
  return ctx;
}
