"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import {
  DEFAULT_PERIOD_TIMINGS,
  DEFAULT_WORKING_DAYS,
  SEED_ACADEMIC_YEARS,
  SEED_ASSIGNMENTS,
  SEED_CLASS_SECTIONS,
  SEED_EXAMINATIONS,
  SEED_LESSON_PLANS,
  SEED_STUDENTS,
  SEED_SUBJECTS,
  SEED_TIMETABLE_SLOTS,
} from "@/data/academic-seed";
import { useAuth } from "@/context/auth-context";
import { readStorage, writeStorage } from "@/lib/storage";
import { getInitials } from "@/lib/utils";
import type {
  AcademicTerm,
  AcademicYear,
  AssignmentRecord,
  ClassSection,
  ExaminationRecord,
  ExamResultWorkflowStatus,
  ExamScheduleItem,
  LessonPlan,
  PeriodTiming,
  StudentDocument,
  StudentRecord,
  StudentStatus,
  SubjectRecord,
  TimetableSlot,
  WeekDay,
} from "@/types/academic";

const KEYS = {
  YEARS: "oakridge_sms_v1_acad_years",
  CLASSES: "oakridge_sms_v1_acad_classes",
  SUBJECTS: "oakridge_sms_v1_acad_subjects",
  STUDENTS: "oakridge_sms_v1_acad_students",
  TIMETABLE: "oakridge_sms_v1_acad_timetable",
  LESSONS: "oakridge_sms_v1_acad_lessons",
  ASSIGNMENTS: "oakridge_sms_v1_acad_assignments",
  EXAMS: "oakridge_sms_v1_acad_exams",
  PERIODS: "oakridge_sms_v1_acad_periods",
  DAYS: "oakridge_sms_v1_acad_days",
} as const;

export interface OpResult {
  ok: boolean;
  error?: string;
}

export function computeGrade(pct: number): { grade: string; pass: boolean } {
  if (pct >= 90) return { grade: "A+", pass: true };
  if (pct >= 80) return { grade: "A", pass: true };
  if (pct >= 70) return { grade: "B+", pass: true };
  if (pct >= 60) return { grade: "B", pass: true };
  if (pct >= 50) return { grade: "C", pass: true };
  if (pct >= 36) return { grade: "D", pass: true };
  return { grade: "F", pass: false };
}

interface AcademicContextValue {
  academicYears: AcademicYear[];
  activeYear: AcademicYear;
  classSections: ClassSection[];
  subjects: SubjectRecord[];
  students: StudentRecord[];
  workingDays: WeekDay[];
  periodTimings: PeriodTiming[];
  timetableSlots: TimetableSlot[];
  lessonPlans: LessonPlan[];
  assignments: AssignmentRecord[];
  examinations: ExaminationRecord[];

  // Helpers
  getClassLabel: (classSectionId: string) => string;
  getSubjectName: (subjectId: string) => string;
  getTeacherName: (teacherId: string) => string;
  getYearLabel: (yearId: string) => string;

  // Student operations
  registerStudent: (input: Omit<StudentRecord, "id" | "avatarInitials" | "documents" | "academicHistory" | "activityLog">) => OpResult;
  updateStudent: (id: string, patch: Partial<StudentRecord>, reason?: string) => OpResult;
  changeStudentStatus: (id: string, status: StudentStatus, note: string) => OpResult;
  addStudentDocument: (id: string, doc: Omit<StudentDocument, "id" | "uploadedAt" | "uploadedBy">) => OpResult;
  toggleDocumentVerified: (studentId: string, docId: string) => OpResult;
  transferOrPromoteStudent: (studentId: string, targetClassSectionId: string, targetYearId: string, mode: "Promoted" | "Transferred", note: string) => OpResult;

  // Class & Section
  createClassSection: (input: Omit<ClassSection, "id">) => OpResult;
  updateClassSection: (id: string, patch: Partial<ClassSection>) => OpResult;

  // Subjects
  createSubject: (input: Omit<SubjectRecord, "id">) => OpResult;
  updateSubject: (id: string, patch: Partial<SubjectRecord>) => OpResult;

  // Academic Years & Terms
  createAcademicYear: (input: { label: string; startDate: string; endDate: string; terms: Omit<AcademicTerm, "id">[] }) => OpResult;
  setActiveAcademicYear: (yearId: string) => OpResult;

  // Timetable with conflict detection
  setWorkingDays: (days: WeekDay[]) => void;
  updatePeriodTiming: (index: number, startTime: string, endTime: string) => void;
  addTimetableSlot: (slot: Omit<TimetableSlot, "id">) => OpResult;
  deleteTimetableSlot: (id: string) => OpResult;

  // Lesson plans
  saveLessonPlan: (plan: Omit<LessonPlan, "id"> & { id?: string }) => OpResult;
  setLessonPlanStatus: (id: string, status: LessonPlan["status"]) => OpResult;

  // Homework
  createAssignment: (input: Omit<AssignmentRecord, "id" | "submissions" | "status">) => OpResult;
  cancelAssignment: (id: string) => OpResult;
  reviewSubmission: (assignmentId: string, studentId: string, marks: number, feedback: string) => OpResult;

  // Examinations & Results
  createExamination: (input: Omit<ExaminationRecord, "id" | "marks" | "resultStatus">) => OpResult;
  addExamSchedule: (examId: string, item: Omit<ExamScheduleItem, "id">) => OpResult;
  saveMarkEntry: (examId: string, studentId: string, subjectId: string, classSectionId: string, obtainedMarks: number, submit: boolean) => OpResult;
  updateExamResultStatus: (examId: string, status: ExamResultWorkflowStatus) => OpResult;

  resetAcademicData: () => void;
}

const AcademicContext = createContext<AcademicContextValue | null>(null);

export function AcademicProvider({ children }: { children: React.ReactNode }) {
  const { currentUser, users } = useAuth();
  const [academicYears, setAcademicYears] = useState<AcademicYear[]>(SEED_ACADEMIC_YEARS);
  const [classSections, setClassSections] = useState<ClassSection[]>(SEED_CLASS_SECTIONS);
  const [subjects, setSubjects] = useState<SubjectRecord[]>(SEED_SUBJECTS);
  const [students, setStudents] = useState<StudentRecord[]>(SEED_STUDENTS);
  const [workingDays, setWorkingDaysState] = useState<WeekDay[]>(DEFAULT_WORKING_DAYS);
  const [periodTimings, setPeriodTimingsState] = useState<PeriodTiming[]>(DEFAULT_PERIOD_TIMINGS);
  const [timetableSlots, setTimetableSlots] = useState<TimetableSlot[]>(SEED_TIMETABLE_SLOTS);
  const [lessonPlans, setLessonPlans] = useState<LessonPlan[]>(SEED_LESSON_PLANS);
  const [assignments, setAssignments] = useState<AssignmentRecord[]>(SEED_ASSIGNMENTS);
  const [examinations, setExaminations] = useState<ExaminationRecord[]>(SEED_EXAMINATIONS);

  useEffect(() => {
    const y = readStorage<AcademicYear[] | null>(KEYS.YEARS, null);
    const c = readStorage<ClassSection[] | null>(KEYS.CLASSES, null);
    const s = readStorage<SubjectRecord[] | null>(KEYS.SUBJECTS, null);
    const st = readStorage<StudentRecord[] | null>(KEYS.STUDENTS, null);
    const tt = readStorage<TimetableSlot[] | null>(KEYS.TIMETABLE, null);
    const lp = readStorage<LessonPlan[] | null>(KEYS.LESSONS, null);
    const hw = readStorage<AssignmentRecord[] | null>(KEYS.ASSIGNMENTS, null);
    const ex = readStorage<ExaminationRecord[] | null>(KEYS.EXAMS, null);
    const pr = readStorage<PeriodTiming[] | null>(KEYS.PERIODS, null);
    const dy = readStorage<WeekDay[] | null>(KEYS.DAYS, null);
    if (y?.length) setAcademicYears(y);
    if (c?.length) setClassSections(c);
    if (s?.length) setSubjects(s);
    if (st?.length) setStudents(st);
    if (tt) setTimetableSlots(tt);
    if (lp) setLessonPlans(lp);
    if (hw) setAssignments(hw);
    if (ex) setExaminations(ex);
    if (pr?.length) setPeriodTimingsState(pr);
    if (dy?.length) setWorkingDaysState(dy);
  }, []);

  const actorName = currentUser?.fullName ?? "System";

  const activeYear = useMemo(
    () => academicYears.find((y) => y.isActive) ?? academicYears[academicYears.length - 1],
    [academicYears]
  );

  const getClassLabel = useCallback(
    (id: string) => {
      const cls = classSections.find((c) => c.id === id);
      return cls ? `${cls.grade}-${cls.section}` : "Unassigned";
    },
    [classSections]
  );

  const getSubjectName = useCallback(
    (id: string) => subjects.find((s) => s.id === id)?.name ?? "Unknown Subject",
    [subjects]
  );

  const getTeacherName = useCallback(
    (id: string) => users.find((u) => u.id === id)?.fullName ?? "Unassigned",
    [users]
  );

  const getYearLabel = useCallback(
    (id: string) => academicYears.find((y) => y.id === id)?.label ?? id,
    [academicYears]
  );

  // ---- Student Ops ----
  const persistStudents = useCallback((next: StudentRecord[]) => {
    setStudents(next);
    writeStorage(KEYS.STUDENTS, next);
  }, []);

  const registerStudent = useCallback(
    (input: Omit<StudentRecord, "id" | "avatarInitials" | "documents" | "academicHistory" | "activityLog">): OpResult => {
      if (!currentUser || (currentUser.role !== "principal" && currentUser.role !== "office")) {
        return { ok: false, error: "Only Principal or Office Staff can register students." };
      }
      if (!input.fullName.trim() || !input.studentId.trim() || !input.admissionNumber.trim()) {
        return { ok: false, error: "Full name, Student ID, and Admission Number are required." };
      }
      if (students.some((s) => s.studentId.toLowerCase() === input.studentId.trim().toLowerCase())) {
        return { ok: false, error: "A student with this Student ID already exists." };
      }
      if (students.some((s) => s.admissionNumber.toLowerCase() === input.admissionNumber.trim().toLowerCase())) {
        return { ok: false, error: "A student with this Admission Number already exists." };
      }
      const now = new Date().toISOString();
      const rec: StudentRecord = {
        ...input,
        id: `stu-${Date.now().toString(36)}`,
        avatarInitials: getInitials(input.fullName),
        documents: [],
        academicHistory: [
          {
            academicYearLabel: getYearLabel(input.academicYearId),
            classSectionLabel: getClassLabel(input.classSectionId),
            status: "Admitted",
            note: "Initial student registration.",
            recordedAt: now.slice(0, 10),
          },
        ],
        activityLog: [
          {
            id: `act-${Date.now().toString(36)}`,
            timestamp: now,
            actorName,
            action: "REGISTERED",
            details: `Student registered into ${getClassLabel(input.classSectionId)} (${getYearLabel(input.academicYearId)}).`,
          },
        ],
      };
      persistStudents([rec, ...students]);
      return { ok: true };
    },
    [currentUser, students, actorName, getYearLabel, getClassLabel, persistStudents]
  );

  const updateStudent = useCallback(
    (id: string, patch: Partial<StudentRecord>, reason = "Profile updated"): OpResult => {
      if (!currentUser || (currentUser.role !== "principal" && currentUser.role !== "office")) {
        return { ok: false, error: "Unauthorized to edit student records." };
      }
      const next = students.map((s) => {
        if (s.id !== id) return s;
        const fullName = patch.fullName?.trim() || s.fullName;
        return {
          ...s,
          ...patch,
          fullName,
          avatarInitials: getInitials(fullName),
          activityLog: [
            {
              id: `act-${Date.now().toString(36)}`,
              timestamp: new Date().toISOString(),
              actorName,
              action: "UPDATED",
              details: reason,
            },
            ...s.activityLog,
          ],
        };
      });
      persistStudents(next);
      return { ok: true };
    },
    [currentUser, students, actorName, persistStudents]
  );

  const changeStudentStatus = useCallback(
    (id: string, status: StudentStatus, note: string): OpResult =>
      updateStudent(id, { status }, `Status changed to '${status}'. ${note}`.trim()),
    [updateStudent]
  );

  const addStudentDocument = useCallback(
    (id: string, doc: Omit<StudentDocument, "id" | "uploadedAt" | "uploadedBy">): OpResult => {
      if (!currentUser || (currentUser.role !== "principal" && currentUser.role !== "office")) {
        return { ok: false, error: "Unauthorized to manage student documents." };
      }
      const newDoc: StudentDocument = {
        ...doc,
        id: `doc-${Date.now().toString(36)}`,
        uploadedAt: new Date().toISOString().slice(0, 10),
        uploadedBy: actorName,
      };
      const next = students.map((s) =>
        s.id === id
          ? {
              ...s,
              documents: [newDoc, ...s.documents],
              activityLog: [
                {
                  id: `act-${Date.now().toString(36)}`,
                  timestamp: new Date().toISOString(),
                  actorName,
                  action: "DOCUMENT_ADDED",
                  details: `Uploaded '${doc.title}' (${doc.fileName}).`,
                },
                ...s.activityLog,
              ],
            }
          : s
      );
      persistStudents(next);
      return { ok: true };
    },
    [currentUser, students, actorName, persistStudents]
  );

  const toggleDocumentVerified = useCallback(
    (studentId: string, docId: string): OpResult => {
      if (!currentUser || (currentUser.role !== "principal" && currentUser.role !== "office")) {
        return { ok: false, error: "Unauthorized to verify documents." };
      }
      const next = students.map((s) =>
        s.id === studentId
          ? {
              ...s,
              documents: s.documents.map((d) =>
                d.id === docId ? { ...d, verified: !d.verified } : d
              ),
            }
          : s
      );
      persistStudents(next);
      return { ok: true };
    },
    [currentUser, students, persistStudents]
  );

  const transferOrPromoteStudent = useCallback(
    (
      studentId: string,
      targetClassSectionId: string,
      targetYearId: string,
      mode: "Promoted" | "Transferred",
      note: string
    ): OpResult => {
      if (!currentUser || (currentUser.role !== "principal" && currentUser.role !== "office")) {
        return { ok: false, error: "Only Principal or Office Staff can transfer/promote students." };
      }
      const target = students.find((s) => s.id === studentId);
      if (!target) return { ok: false, error: "Student not found." };
      const now = new Date().toISOString();
      const next = students.map((s) => {
        if (s.id !== studentId) return s;
        return {
          ...s,
          classSectionId: targetClassSectionId,
          academicYearId: targetYearId,
          academicHistory: [
            ...s.academicHistory,
            {
              academicYearLabel: getYearLabel(targetYearId),
              classSectionLabel: getClassLabel(targetClassSectionId),
              status: mode,
              note: note || `${mode} from ${getClassLabel(s.classSectionId)}.`,
              recordedAt: now.slice(0, 10),
            },
          ],
          activityLog: [
            {
              id: `act-${Date.now().toString(36)}`,
              timestamp: now,
              actorName,
              action: mode.toUpperCase(),
              details: `${mode} from ${getClassLabel(s.classSectionId)} to ${getClassLabel(targetClassSectionId)} (${getYearLabel(targetYearId)}).`,
            },
            ...s.activityLog,
          ],
        };
      });
      persistStudents(next);
      return { ok: true };
    },
    [currentUser, students, actorName, getYearLabel, getClassLabel, persistStudents]
  );

  // ---- Class & Section ----
  const createClassSection = useCallback(
    (input: Omit<ClassSection, "id">): OpResult => {
      if (currentUser?.role !== "principal") {
        return { ok: false, error: "Only the Principal can create classes and sections." };
      }
      const duplicate = classSections.some(
        (c) =>
          c.academicYearId === input.academicYearId &&
          c.grade.trim().toLowerCase() === input.grade.trim().toLowerCase() &&
          c.section.trim().toLowerCase() === input.section.trim().toLowerCase()
      );
      if (duplicate) {
        return {
          ok: false,
          error: `${input.grade}-${input.section} already exists in ${getYearLabel(input.academicYearId)}. Duplicate class-section combinations are blocked.`,
        };
      }
      const next = [...classSections, { ...input, id: `cls-${Date.now().toString(36)}` }];
      setClassSections(next);
      writeStorage(KEYS.CLASSES, next);
      return { ok: true };
    },
    [currentUser, classSections, getYearLabel]
  );

  const updateClassSection = useCallback(
    (id: string, patch: Partial<ClassSection>): OpResult => {
      if (currentUser?.role !== "principal") {
        return { ok: false, error: "Only the Principal can edit classes and sections." };
      }
      const next = classSections.map((c) => (c.id === id ? { ...c, ...patch } : c));
      setClassSections(next);
      writeStorage(KEYS.CLASSES, next);
      return { ok: true };
    },
    [currentUser, classSections]
  );

  // ---- Subjects ----
  const createSubject = useCallback(
    (input: Omit<SubjectRecord, "id">): OpResult => {
      if (currentUser?.role !== "principal") {
        return { ok: false, error: "Only the Principal can create subjects." };
      }
      if (subjects.some((s) => s.academicYearId === input.academicYearId && s.code.toLowerCase() === input.code.toLowerCase())) {
        return { ok: false, error: `Subject code '${input.code}' already exists in that academic year.` };
      }
      const next = [...subjects, { ...input, id: `sub-${Date.now().toString(36)}` }];
      setSubjects(next);
      writeStorage(KEYS.SUBJECTS, next);
      return { ok: true };
    },
    [currentUser, subjects]
  );

  const updateSubject = useCallback(
    (id: string, patch: Partial<SubjectRecord>): OpResult => {
      if (currentUser?.role !== "principal") {
        return { ok: false, error: "Only the Principal can modify subjects." };
      }
      const next = subjects.map((s) => (s.id === id ? { ...s, ...patch } : s));
      setSubjects(next);
      writeStorage(KEYS.SUBJECTS, next);
      return { ok: true };
    },
    [currentUser, subjects]
  );

  // ---- Academic Years ----
  const createAcademicYear = useCallback(
    (input: { label: string; startDate: string; endDate: string; terms: Omit<AcademicTerm, "id">[] }): OpResult => {
      if (currentUser?.role !== "principal") {
        return { ok: false, error: "Only the Principal can create academic years." };
      }
      if (academicYears.some((y) => y.label === input.label.trim())) {
        return { ok: false, error: `Academic year '${input.label}' already exists.` };
      }
      const newYear: AcademicYear = {
        id: `ay-${Date.now().toString(36)}`,
        label: input.label.trim(),
        startDate: input.startDate,
        endDate: input.endDate,
        isActive: false,
        terms: input.terms.map((t, i) => ({ ...t, id: `term-${Date.now().toString(36)}-${i}` })),
      };
      // Preserves all previous academic years without overwriting them
      const next = [...academicYears, newYear];
      setAcademicYears(next);
      writeStorage(KEYS.YEARS, next);
      return { ok: true };
    },
    [currentUser, academicYears]
  );

  const setActiveAcademicYear = useCallback(
    (yearId: string): OpResult => {
      if (currentUser?.role !== "principal") {
        return { ok: false, error: "Only the Principal can change the active academic year." };
      }
      const next = academicYears.map((y) => ({ ...y, isActive: y.id === yearId }));
      setAcademicYears(next);
      writeStorage(KEYS.YEARS, next);
      return { ok: true };
    },
    [currentUser, academicYears]
  );

  // ---- Timetable + Conflict Validation ----
  const setWorkingDays = useCallback((days: WeekDay[]) => {
    if (currentUser?.role !== "principal") return;
    setWorkingDaysState(days);
    writeStorage(KEYS.DAYS, days);
  }, [currentUser]);

  const updatePeriodTiming = useCallback((index: number, startTime: string, endTime: string) => {
    if (currentUser?.role !== "principal") return;
    const next = periodTimings.map((p) => (p.index === index ? { ...p, startTime, endTime } : p));
    setPeriodTimingsState(next);
    writeStorage(KEYS.PERIODS, next);
  }, [currentUser, periodTimings]);

  const addTimetableSlot = useCallback(
    (slot: Omit<TimetableSlot, "id">): OpResult => {
      if (currentUser?.role !== "principal") {
        return { ok: false, error: "Only the Principal can modify the school timetable." };
      }

      const samePeriod = timetableSlots.filter(
        (t) =>
          t.academicYearId === slot.academicYearId &&
          t.day === slot.day &&
          t.periodIndex === slot.periodIndex
      );

      const classConflict = samePeriod.find((t) => t.classSectionId === slot.classSectionId);
      if (classConflict) {
        return {
          ok: false,
          error: `Class conflict: ${getClassLabel(slot.classSectionId)} already has ${getSubjectName(classConflict.subjectId)} scheduled on ${slot.day} Period ${slot.periodIndex}.`,
        };
      }

      const teacherConflict = samePeriod.find((t) => t.teacherId === slot.teacherId);
      if (teacherConflict) {
        return {
          ok: false,
          error: `Teacher conflict: ${getTeacherName(slot.teacherId)} is already teaching ${getClassLabel(teacherConflict.classSectionId)} on ${slot.day} Period ${slot.periodIndex}.`,
        };
      }

      const roomConflict = samePeriod.find(
        (t) => t.room.trim().toLowerCase() === slot.room.trim().toLowerCase()
      );
      if (roomConflict) {
        return {
          ok: false,
          error: `Classroom conflict: '${slot.room}' is already booked by ${getClassLabel(roomConflict.classSectionId)} on ${slot.day} Period ${slot.periodIndex}.`,
        };
      }

      const next = [...timetableSlots, { ...slot, id: `tt-${Date.now().toString(36)}` }];
      setTimetableSlots(next);
      writeStorage(KEYS.TIMETABLE, next);
      return { ok: true };
    },
    [currentUser, timetableSlots, getClassLabel, getSubjectName, getTeacherName]
  );

  const deleteTimetableSlot = useCallback(
    (id: string): OpResult => {
      if (currentUser?.role !== "principal") {
        return { ok: false, error: "Only the Principal can remove timetable slots." };
      }
      const next = timetableSlots.filter((t) => t.id !== id);
      setTimetableSlots(next);
      writeStorage(KEYS.TIMETABLE, next);
      return { ok: true };
    },
    [currentUser, timetableSlots]
  );

  // ---- Lesson Plans ----
  const saveLessonPlan = useCallback(
    (plan: Omit<LessonPlan, "id"> & { id?: string }): OpResult => {
      if (!currentUser || (currentUser.role !== "principal" && currentUser.role !== "teacher")) {
        return { ok: false, error: "Unauthorized to manage lesson plans." };
      }
      if (currentUser.role === "teacher" && plan.teacherId !== currentUser.id) {
        return { ok: false, error: "Teachers can only manage lesson plans for their assigned classes." };
      }
      const next = plan.id
        ? lessonPlans.map((lp) => (lp.id === plan.id ? { ...plan, id: plan.id } : lp))
        : [{ ...plan, id: `lp-${Date.now().toString(36)}` }, ...lessonPlans];
      setLessonPlans(next);
      writeStorage(KEYS.LESSONS, next);
      return { ok: true };
    },
    [currentUser, lessonPlans]
  );

  const setLessonPlanStatus = useCallback(
    (id: string, status: LessonPlan["status"]): OpResult => {
      const target = lessonPlans.find((l) => l.id === id);
      if (!target) return { ok: false, error: "Lesson plan not found." };
      if (currentUser?.role === "teacher" && target.teacherId !== currentUser.id) {
        return { ok: false, error: "Unauthorized to update another teacher's lesson plan." };
      }
      const next = lessonPlans.map((l) =>
        l.id === id
          ? { ...l, status, completedDate: status === "completed" ? new Date().toISOString().slice(0, 10) : undefined }
          : l
      );
      setLessonPlans(next);
      writeStorage(KEYS.LESSONS, next);
      return { ok: true };
    },
    [currentUser, lessonPlans]
  );

  // ---- Homework ----
  const createAssignment = useCallback(
    (input: Omit<AssignmentRecord, "id" | "submissions" | "status">): OpResult => {
      if (!currentUser || (currentUser.role !== "principal" && currentUser.role !== "teacher")) {
        return { ok: false, error: "Only teachers or the Principal can create assignments." };
      }
      const classStudents = students.filter(
        (s) => s.classSectionId === input.classSectionId && s.status === "active"
      );
      const rec: AssignmentRecord = {
        ...input,
        id: `asg-${Date.now().toString(36)}`,
        status: "active",
        submissions: classStudents.map((s) => ({ studentId: s.id, status: "pending" })),
      };
      const next = [rec, ...assignments];
      setAssignments(next);
      writeStorage(KEYS.ASSIGNMENTS, next);
      return { ok: true };
    },
    [currentUser, students, assignments]
  );

  const cancelAssignment = useCallback(
    (id: string): OpResult => {
      const target = assignments.find((a) => a.id === id);
      if (!target) return { ok: false, error: "Assignment not found." };
      if (currentUser?.role === "teacher" && target.teacherId !== currentUser.id) {
        return { ok: false, error: "Teachers can only cancel their own assignments." };
      }
      const next = assignments.map((a) => (a.id === id ? { ...a, status: "cancelled" as const } : a));
      setAssignments(next);
      writeStorage(KEYS.ASSIGNMENTS, next);
      return { ok: true };
    },
    [currentUser, assignments]
  );

  const reviewSubmission = useCallback(
    (assignmentId: string, studentId: string, marks: number, feedback: string): OpResult => {
      if (!currentUser || (currentUser.role !== "principal" && currentUser.role !== "teacher")) {
        return { ok: false, error: "Unauthorized to review submissions." };
      }
      const next = assignments.map((a) => {
        if (a.id !== assignmentId) return a;
        const exists = a.submissions.some((sub) => sub.studentId === studentId);
        const updatedSubs = exists
          ? a.submissions.map((sub) =>
              sub.studentId === studentId
                ? {
                    ...sub,
                    status: "reviewed" as const,
                    marks: Math.max(0, Math.min(a.maxMarks, marks)),
                    maxMarks: a.maxMarks,
                    feedback,
                  }
                : sub
            )
          : [
              ...a.submissions,
              {
                studentId,
                status: "reviewed" as const,
                marks: Math.max(0, Math.min(a.maxMarks, marks)),
                maxMarks: a.maxMarks,
                feedback,
              },
            ];
        return { ...a, submissions: updatedSubs };
      });
      setAssignments(next);
      writeStorage(KEYS.ASSIGNMENTS, next);
      return { ok: true };
    },
    [currentUser, assignments]
  );

  // ---- Examinations & Marks ----
  const createExamination = useCallback(
    (input: Omit<ExaminationRecord, "id" | "marks" | "resultStatus">): OpResult => {
      if (currentUser?.role !== "principal") {
        return { ok: false, error: "Only the Principal can create examinations." };
      }
      const next: ExaminationRecord[] = [
        { ...input, id: `exam-${Date.now().toString(36)}`, marks: [], resultStatus: "draft" },
        ...examinations,
      ];
      setExaminations(next);
      writeStorage(KEYS.EXAMS, next);
      return { ok: true };
    },
    [currentUser, examinations]
  );

  const addExamSchedule = useCallback(
    (examId: string, item: Omit<ExamScheduleItem, "id">): OpResult => {
      if (currentUser?.role !== "principal") {
        return { ok: false, error: "Only the Principal can edit examination schedules." };
      }
      const next = examinations.map((ex) =>
        ex.id === examId
          ? { ...ex, schedules: [...ex.schedules, { ...item, id: `es-${Date.now().toString(36)}` }] }
          : ex
      );
      setExaminations(next);
      writeStorage(KEYS.EXAMS, next);
      return { ok: true };
    },
    [currentUser, examinations]
  );

  const saveMarkEntry = useCallback(
    (
      examId: string,
      studentId: string,
      subjectId: string,
      classSectionId: string,
      obtainedMarks: number,
      submit: boolean
    ): OpResult => {
      if (!currentUser || (currentUser.role !== "principal" && currentUser.role !== "teacher")) {
        return { ok: false, error: "Unauthorized to enter marks." };
      }
      const exam = examinations.find((e) => e.id === examId);
      if (!exam) return { ok: false, error: "Examination not found." };
      if (exam.resultStatus === "published") {
        return { ok: false, error: "Published examination results are locked from direct edits." };
      }
      const sched = exam.schedules.find(
        (s) => s.classSectionId === classSectionId && s.subjectId === subjectId
      );
      const max = sched?.maxMarks ?? 50;
      const safeMarks = Math.max(0, Math.min(max, obtainedMarks));
      const now = new Date().toISOString().slice(0, 10);

      const next = examinations.map((ex) => {
        if (ex.id !== examId) return ex;
        const idx = ex.marks.findIndex(
          (m) => m.studentId === studentId && m.subjectId === subjectId
        );
        const entry = {
          studentId,
          subjectId,
          classSectionId,
          obtainedMarks: safeMarks,
          status: submit ? ("submitted" as const) : ("draft" as const),
          updatedBy: actorName,
          updatedAt: now,
        };
        const marks = idx >= 0 ? ex.marks.map((m, i) => (i === idx ? entry : m)) : [...ex.marks, entry];
        return {
          ...ex,
          marks,
          resultStatus: submit && ex.resultStatus === "draft" ? ("submitted" as const) : ex.resultStatus,
        };
      });
      setExaminations(next);
      writeStorage(KEYS.EXAMS, next);
      return { ok: true };
    },
    [currentUser, examinations, actorName]
  );

  const updateExamResultStatus = useCallback(
    (examId: string, status: ExamResultWorkflowStatus): OpResult => {
      if (currentUser?.role !== "principal") {
        return {
          ok: false,
          error: "Only the Principal can approve or publish examination results. AI agents cannot auto-publish results.",
        };
      }
      const now = new Date().toISOString().slice(0, 10);
      const next = examinations.map((ex) =>
        ex.id === examId
          ? {
              ...ex,
              resultStatus: status,
              marks: ex.marks.map((m) => ({ ...m, status })),
              ...(status === "published" ? { publishedAt: now, publishedBy: actorName } : {}),
            }
          : ex
      );
      setExaminations(next);
      writeStorage(KEYS.EXAMS, next);
      return { ok: true };
    },
    [currentUser, examinations, actorName]
  );

  const resetAcademicData = useCallback(() => {
    setAcademicYears(SEED_ACADEMIC_YEARS);
    setClassSections(SEED_CLASS_SECTIONS);
    setSubjects(SEED_SUBJECTS);
    setStudents(SEED_STUDENTS);
    setWorkingDaysState(DEFAULT_WORKING_DAYS);
    setPeriodTimingsState(DEFAULT_PERIOD_TIMINGS);
    setTimetableSlots(SEED_TIMETABLE_SLOTS);
    setLessonPlans(SEED_LESSON_PLANS);
    setAssignments(SEED_ASSIGNMENTS);
    setExaminations(SEED_EXAMINATIONS);
    Object.values(KEYS).forEach((k) => writeStorage(k, null));
  }, []);

  const value = useMemo<AcademicContextValue>(
    () => ({
      academicYears,
      activeYear,
      classSections,
      subjects,
      students,
      workingDays,
      periodTimings,
      timetableSlots,
      lessonPlans,
      assignments,
      examinations,
      getClassLabel,
      getSubjectName,
      getTeacherName,
      getYearLabel,
      registerStudent,
      updateStudent,
      changeStudentStatus,
      addStudentDocument,
      toggleDocumentVerified,
      transferOrPromoteStudent,
      createClassSection,
      updateClassSection,
      createSubject,
      updateSubject,
      createAcademicYear,
      setActiveAcademicYear,
      setWorkingDays,
      updatePeriodTiming,
      addTimetableSlot,
      deleteTimetableSlot,
      saveLessonPlan,
      setLessonPlanStatus,
      createAssignment,
      cancelAssignment,
      reviewSubmission,
      createExamination,
      addExamSchedule,
      saveMarkEntry,
      updateExamResultStatus,
      resetAcademicData,
    }),
    [
      academicYears, activeYear, classSections, subjects, students,
      workingDays, periodTimings, timetableSlots, lessonPlans, assignments, examinations,
      getClassLabel, getSubjectName, getTeacherName, getYearLabel,
      registerStudent, updateStudent, changeStudentStatus, addStudentDocument, toggleDocumentVerified, transferOrPromoteStudent,
      createClassSection, updateClassSection, createSubject, updateSubject,
      createAcademicYear, setActiveAcademicYear, setWorkingDays, updatePeriodTiming, addTimetableSlot, deleteTimetableSlot,
      saveLessonPlan, setLessonPlanStatus, createAssignment, cancelAssignment, reviewSubmission,
      createExamination, addExamSchedule, saveMarkEntry, updateExamResultStatus, resetAcademicData,
    ]
  );

  return <AcademicContext.Provider value={value}>{children}</AcademicContext.Provider>;
}

export function useAcademic(): AcademicContextValue {
  const ctx = useContext(AcademicContext);
  if (!ctx) throw new Error("useAcademic must be used within AcademicProvider.");
  return ctx;
}
