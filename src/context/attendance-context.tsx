"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "@/context/auth-context";
import { useAcademic } from "@/context/academic-context";
import { readStorage, writeStorage } from "@/lib/storage";
import { isValidRecipientPhone, renderAttendanceTemplate } from "@/lib/whatsapp-adapter";
import {
  DEFAULT_ATTENDANCE_SETTINGS,
  isValidAttendanceDate,
  type AttendanceCorrectionEntry,
  type AttendanceNotificationType,
  type AttendancePolicySettings,
  type AttendanceRecord,
  type AttendanceStatus,
  type WhatsAppNotificationEvent,
} from "@/types/attendance";

const KEYS = {
  RECORDS: "oakridge_sms_v1_att_records",
  CORRECTIONS: "oakridge_sms_v1_att_corrections",
  NOTIFICATIONS: "oakridge_sms_v1_att_notifications",
  SETTINGS: "oakridge_sms_v1_att_settings",
} as const;

export const TODAY_ISO = "2026-12-23";

function buildSeedRecords(): AttendanceRecord[] {
  const mk = (
    studentId: string,
    classSectionId: string,
    date: string,
    status: AttendanceStatus,
    remarks?: string
  ): AttendanceRecord => ({
    id: `${studentId}|${classSectionId}|${date}`,
    studentId,
    classSectionId,
    academicYearId: "ay-2026-27",
    date,
    status,
    remarks,
    isDraft: false,
    markedByUserId: "usr-teacher-01",
    markedByName: "Meera Iyer",
    version: 1,
    updatedAt: `${date}T09:10:00Z`,
  });

  return [
    mk("usr-student-01", "cls-26-8a", "2026-12-23", "present"),
    mk("stu-8a-07", "cls-26-8a", "2026-12-23", "present"),
    mk("usr-student-01", "cls-26-8a", "2026-12-22", "present"),
    mk("stu-8a-07", "cls-26-8a", "2026-12-22", "late", "School bus delayed"),
    mk("usr-student-02", "cls-26-5b", "2026-12-22", "present"),
    mk("usr-student-03", "cls-26-9a", "2026-12-22", "absent", "No prior notice"),
    mk("stu-9a-02", "cls-26-9a", "2026-12-22", "present"),
    mk("stu-8b-12", "cls-26-8b", "2026-12-22", "absent"),
    mk("stu-10a-05", "cls-26-10a", "2026-12-22", "excused", "Approved medical leave"),
    mk("usr-student-01", "cls-26-8a", "2026-12-21", "present"),
    mk("stu-8a-07", "cls-26-8a", "2026-12-21", "present"),
    mk("usr-student-02", "cls-26-5b", "2026-12-21", "present"),
    mk("usr-student-03", "cls-26-9a", "2026-12-21", "absent"),
    mk("stu-9a-02", "cls-26-9a", "2026-12-21", "present"),
    mk("stu-8b-12", "cls-26-8b", "2026-12-21", "late"),
    mk("stu-10a-05", "cls-26-10a", "2026-12-21", "present"),
    mk("usr-student-01", "cls-26-8a", "2026-12-19", "excused", "Family function approved"),
    mk("stu-8a-07", "cls-26-8a", "2026-12-19", "present"),
    mk("usr-student-02", "cls-26-5b", "2026-12-19", "present"),
    mk("usr-student-03", "cls-26-9a", "2026-12-19", "present"),
    mk("stu-8b-12", "cls-26-8b", "2026-12-19", "absent"),
  ];
}

export interface SaveClassAttendanceResult {
  ok: boolean;
  error?: string;
  savedCount: number;
  skippedSubmitted: number;
  queuedEvents: number;
  duplicatesSkipped: number;
  failedDeliveries: number;
}

interface AttendanceContextValue {
  records: AttendanceRecord[];
  corrections: AttendanceCorrectionEntry[];
  notifications: WhatsAppNotificationEvent[];
  settings: AttendancePolicySettings;
  canTeacherMarkClass: (classSectionId: string) => boolean;
  saveClassAttendance: (params: {
    classSectionId: string;
    date: string;
    entries: { studentId: string; status: AttendanceStatus; remarks?: string }[];
    isDraft: boolean;
  }) => Promise<SaveClassAttendanceResult>;
  correctAttendanceRecord: (params: {
    recordId: string;
    newStatus: AttendanceStatus;
    reason: string;
  }) => Promise<{ ok: boolean; error?: string; notificationQueued?: boolean }>;
  retryNotification: (eventId: string) => Promise<{ ok: boolean; error?: string }>;
  updateSettings: (patch: Partial<AttendancePolicySettings>) => { ok: boolean; error?: string };
  updateTemplate: (type: AttendanceNotificationType, body: string) => { ok: boolean; error?: string };
  resetAttendanceData: () => void;
}

const AttendanceContext = createContext<AttendanceContextValue | null>(null);

export function AttendanceProvider({ children }: { children: React.ReactNode }) {
  const { currentUser } = useAuth();
  const { students, classSections, activeYear, getClassLabel } = useAcademic();

  const [records, setRecords] = useState<AttendanceRecord[]>(buildSeedRecords);
  const [corrections, setCorrections] = useState<AttendanceCorrectionEntry[]>([]);
  const [notifications, setNotifications] = useState<WhatsAppNotificationEvent[]>([]);
  const [settings, setSettings] = useState<AttendancePolicySettings>(DEFAULT_ATTENDANCE_SETTINGS);

  // In-flight idempotency lock preventing concurrent duplicate dispatches
  const inFlightKeysRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    const r = readStorage<AttendanceRecord[] | null>(KEYS.RECORDS, null);
    const c = readStorage<AttendanceCorrectionEntry[] | null>(KEYS.CORRECTIONS, null);
    const n = readStorage<WhatsAppNotificationEvent[] | null>(KEYS.NOTIFICATIONS, null);
    const s = readStorage<AttendancePolicySettings | null>(KEYS.SETTINGS, null);
    if (r?.length) setRecords(r);
    if (c) setCorrections(c);
    if (n) setNotifications(n);
    if (s) {
      setSettings({
        ...DEFAULT_ATTENDANCE_SETTINGS,
        ...s,
        templates: { ...DEFAULT_ATTENDANCE_SETTINGS.templates, ...(s.templates ?? {}) },
      });
    }
  }, []);

  const persistRecords = useCallback((next: AttendanceRecord[]) => {
    setRecords(next);
    writeStorage(KEYS.RECORDS, next);
  }, []);

  const persistCorrections = useCallback((next: AttendanceCorrectionEntry[]) => {
    setCorrections(next);
    writeStorage(KEYS.CORRECTIONS, next);
  }, []);

  const appendNotifications = useCallback((incoming: WhatsAppNotificationEvent[]) => {
    setNotifications((prev) => {
      const seen = new Set(prev.map((p) => p.eventKey));
      const uniqueIncoming = incoming.filter((e) => {
        if (seen.has(e.eventKey)) return false;
        seen.add(e.eventKey);
        return true;
      });
      const next = [...uniqueIncoming, ...prev];
      writeStorage(KEYS.NOTIFICATIONS, next);
      return next;
    });
  }, []);

  const updateNotificationById = useCallback(
    (id: string, updater: (prev: WhatsAppNotificationEvent) => WhatsAppNotificationEvent) => {
      setNotifications((prev) => {
        const next = prev.map((n) => (n.id === id ? updater(n) : n));
        writeStorage(KEYS.NOTIFICATIONS, next);
        return next;
      });
    },
    []
  );

  const canTeacherMarkClass = useCallback(
    (classSectionId: string) => {
      if (!currentUser) return false;
      if (currentUser.role === "principal") return true;
      if (currentUser.role !== "teacher") return false;
      const cls = classSections.find((c) => c.id === classSectionId);
      if (!cls) return false;
      const label = `${cls.grade}-${cls.section}`;
      return (
        cls.classTeacherId === currentUser.id ||
        Boolean(currentUser.assignedClasses?.includes(label))
      );
    },
    [currentUser, classSections]
  );

  const attemptDispatch = useCallback(
    async (event: WhatsAppNotificationEvent): Promise<{ ok: boolean; error?: string }> => {
      if (!currentUser) return { ok: false, error: "Unauthenticated caller." };

      // Safe local check for missing/invalid phone before hitting the network
      if (!event.recipientPhone?.trim()) {
        return {
          ok: false,
          error: "Missing parent/guardian phone number on student record.",
        };
      }
      if (!isValidRecipientPhone(event.recipientPhone)) {
        return {
          ok: false,
          error: `Invalid parent/guardian phone number: '${event.recipientPhone}'.`,
        };
      }

      try {
        const res = await fetch("/api/whatsapp/dispatch", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-preview-user-id": currentUser.id,
          },
          body: JSON.stringify({
            eventKey: event.eventKey,
            recipientPhone: event.recipientPhone,
            messageBody: event.messageBody,
          }),
        });
        const data = (await res.json()) as { deliveryStatus?: string; error?: string };
        if (!res.ok) {
          return { ok: false, error: data.error ?? `HTTP ${res.status}` };
        }
        return { ok: true };
      } catch (err) {
        return {
          ok: false,
          error:
            err instanceof Error
              ? err.message
              : "Network error reaching /api/whatsapp/dispatch.",
        };
      }
    },
    [currentUser]
  );

  const saveClassAttendance = useCallback(
    async (params: {
      classSectionId: string;
      date: string;
      entries: { studentId: string; status: AttendanceStatus; remarks?: string }[];
      isDraft: boolean;
    }): Promise<SaveClassAttendanceResult> => {
      if (!isValidAttendanceDate(params.date)) {
        return {
          ok: false,
          error: `Invalid attendance date '${params.date}'. Use YYYY-MM-DD format.`,
          savedCount: 0,
          skippedSubmitted: 0,
          queuedEvents: 0,
          duplicatesSkipped: 0,
          failedDeliveries: 0,
        };
      }

      if (!currentUser || !canTeacherMarkClass(params.classSectionId)) {
        return {
          ok: false,
          error:
            "Unauthorized: only the assigned teacher or Principal can mark attendance for this class.",
          savedCount: 0,
          skippedSubmitted: 0,
          queuedEvents: 0,
          duplicatesSkipped: 0,
          failedDeliveries: 0,
        };
      }

      // Only allow active/pending students enrolled in the selected class
      const validStudentIds = new Set(
        students
          .filter(
            (s) =>
              s.classSectionId === params.classSectionId &&
              s.status !== "transferred" &&
              s.status !== "graduated" &&
              s.status !== "inactive"
          )
          .map((s) => s.id)
      );

      for (const e of params.entries) {
        if (!validStudentIds.has(e.studentId)) {
          return {
            ok: false,
            error:
              "Validation failed: cannot mark attendance for a student outside the selected class or inactive.",
            savedCount: 0,
            skippedSubmitted: 0,
            queuedEvents: 0,
            duplicatesSkipped: 0,
            failedDeliveries: 0,
          };
        }
      }

      // Deduplicate incoming entries within the same batch
      const uniqueEntries = Array.from(
        new Map(params.entries.map((e) => [e.studentId, e])).values()
      );

      const now = new Date().toISOString();
      const map = new Map<string, AttendanceRecord>(records.map((r) => [r.id, r]));
      let savedCount = 0;
      let skippedSubmitted = 0;
      const committedEntries: typeof uniqueEntries = [];

      // 1. COMMIT attendance FIRST (never overwrite already-submitted rows silently!)
      for (const e of uniqueEntries) {
        const recordId = `${e.studentId}|${params.classSectionId}|${params.date}`;
        const existing = map.get(recordId);
        if (existing && !existing.isDraft) {
          skippedSubmitted++;
          continue;
        }
        map.set(recordId, {
          id: recordId,
          studentId: e.studentId,
          classSectionId: params.classSectionId,
          academicYearId: activeYear.id,
          date: params.date,
          status: e.status,
          remarks: e.remarks?.trim() || undefined,
          isDraft: params.isDraft,
          markedByUserId: currentUser.id,
          markedByName: currentUser.fullName,
          version: existing ? existing.version + 1 : 1,
          updatedAt: now,
        });
        savedCount++;
        committedEntries.push(e);
      }

      if (savedCount > 0) {
        persistRecords(Array.from(map.values()));
      }

      // 2. Do NOT send notifications when saving drafts or when disabled
      if (params.isDraft || !settings.notificationsEnabled) {
        return {
          ok: true,
          savedCount,
          skippedSubmitted,
          queuedEvents: 0,
          duplicatesSkipped: 0,
          failedDeliveries: 0,
        };
      }

      // 3. Create idempotent Zoya events with in-flight lock preventing concurrent duplicates
      const existingKeys = new Set(notifications.map((n) => n.eventKey));
      const newEvents: WhatsAppNotificationEvent[] = [];
      let duplicatesSkipped = 0;

      for (const e of committedEntries) {
        const type: AttendanceNotificationType | null =
          e.status === "absent" && settings.notifyOnAbsence
            ? "absence"
            : e.status === "late" && settings.notifyOnLate
            ? "late"
            : null;
        if (!type) continue;

        const eventKey = `${e.studentId}|${params.classSectionId}|${params.date}|${type}`;
        if (existingKeys.has(eventKey) || inFlightKeysRef.current.has(eventKey)) {
          duplicatesSkipped++;
          continue;
        }
        existingKeys.add(eventKey);
        inFlightKeysRef.current.add(eventKey);

        const stu = students.find((s) => s.id === e.studentId);
        if (!stu) {
          inFlightKeysRef.current.delete(eventKey);
          continue;
        }
        const classLabel = getClassLabel(params.classSectionId);
        const body = renderAttendanceTemplate(settings.templates[type], {
          studentName: stu.fullName,
          classLabel,
          date: params.date,
          status: e.status.charAt(0).toUpperCase() + e.status.slice(1),
        });

        newEvents.push({
          id: `wa-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
          eventKey,
          agentId: "zoya",
          type,
          studentId: stu.id,
          studentName: stu.fullName,
          classLabel,
          recipientPhone: stu.guardianPhone ?? "",
          date: params.date,
          attendanceStatus: e.status,
          messageBody: body,
          deliveryStatus: "queued",
          attempts: 0,
          maxRetries: settings.maxRetries,
          createdAt: now,
          updatedAt: now,
        });
      }

      // 4. Attempt delivery honestly (failures NEVER reverse saved attendance)
      let failedDeliveries = 0;
      const finalizedEvents: WhatsAppNotificationEvent[] = [];
      for (const evt of newEvents) {
        try {
          const res = await attemptDispatch(evt);
          const updatedAt = new Date().toISOString();
          if (res.ok) {
            finalizedEvents.push({ ...evt, deliveryStatus: "sent", attempts: 1, updatedAt });
          } else {
            failedDeliveries++;
            finalizedEvents.push({
              ...evt,
              deliveryStatus: "failed",
              attempts: 1,
              lastError: res.error,
              updatedAt,
            });
          }
        } finally {
          inFlightKeysRef.current.delete(evt.eventKey);
        }
      }

      if (finalizedEvents.length > 0) {
        appendNotifications(finalizedEvents);
      }

      return {
        ok: true,
        savedCount,
        skippedSubmitted,
        queuedEvents: finalizedEvents.length,
        duplicatesSkipped,
        failedDeliveries,
      };
    },
    [
      currentUser,
      canTeacherMarkClass,
      students,
      records,
      activeYear.id,
      persistRecords,
      settings,
      notifications,
      getClassLabel,
      attemptDispatch,
      appendNotifications,
    ]
  );

  const correctAttendanceRecord = useCallback(
    async (params: {
      recordId: string;
      newStatus: AttendanceStatus;
      reason: string;
    }): Promise<{ ok: boolean; error?: string; notificationQueued?: boolean }> => {
      if (!currentUser) return { ok: false, error: "Unauthenticated." };
      const target = records.find((r) => r.id === params.recordId);
      if (!target) return { ok: false, error: "Attendance record not found." };

      const isAuthorized =
        currentUser.role === "principal" ||
        currentUser.role === "office" ||
        (currentUser.role === "teacher" && canTeacherMarkClass(target.classSectionId));
      if (!isAuthorized) {
        return { ok: false, error: "Unauthorized to correct this attendance record." };
      }

      if (!params.reason.trim()) {
        return { ok: false, error: "A correction reason is required for the audit trail." };
      }

      if (currentUser.role !== "principal") {
        const diffDays = Math.abs(
          (new Date(TODAY_ISO).getTime() - new Date(target.date).getTime()) / (1000 * 60 * 60 * 24)
        );
        if (diffDays > settings.correctionWindowDays) {
          return {
            ok: false,
            error: `Correction window expired (${settings.correctionWindowDays} days). Only the Principal can edit historical records.`,
          };
        }
      }

      if (target.status === params.newStatus) {
        return { ok: false, error: "Selected status matches the current record." };
      }

      const now = new Date().toISOString();
      const stu = students.find((s) => s.id === target.studentId);
      const nextVersion = target.version + 1;

      persistRecords(
        records.map((r) =>
          r.id === target.id
            ? {
                ...r,
                status: params.newStatus,
                version: nextVersion,
                isDraft: false,
                remarks: `Corrected: ${params.reason.trim()}`,
                updatedAt: now,
              }
            : r
        )
      );

      persistCorrections([
        {
          id: `cor-${Date.now().toString(36)}`,
          recordId: target.id,
          studentId: target.studentId,
          studentName: stu?.fullName ?? target.studentId,
          classSectionId: target.classSectionId,
          date: target.date,
          previousStatus: target.status,
          newStatus: params.newStatus,
          reason: params.reason.trim(),
          correctedByUserId: currentUser.id,
          correctedByName: currentUser.fullName,
          correctedAt: now,
        },
        ...corrections,
      ]);

      let notificationQueued = false;
      if (
        settings.notificationsEnabled &&
        settings.notifyOnCorrection &&
        !target.isDraft &&
        (target.status === "absent" || target.status === "late") &&
        stu
      ) {
        const eventKey = `${target.studentId}|${target.classSectionId}|${target.date}|correction|${target.status}->${params.newStatus}|v${nextVersion}`;
        if (!notifications.some((n) => n.eventKey === eventKey) && !inFlightKeysRef.current.has(eventKey)) {
          inFlightKeysRef.current.add(eventKey);
          try {
            const classLabel = getClassLabel(target.classSectionId);
            const evt: WhatsAppNotificationEvent = {
              id: `wa-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
              eventKey,
              agentId: "zoya",
              type: "correction",
              studentId: stu.id,
              studentName: stu.fullName,
              classLabel,
              recipientPhone: stu.guardianPhone ?? "",
              date: target.date,
              attendanceStatus: params.newStatus,
              messageBody: renderAttendanceTemplate(settings.templates.correction, {
                studentName: stu.fullName,
                classLabel,
                date: target.date,
                status: params.newStatus.charAt(0).toUpperCase() + params.newStatus.slice(1),
              }),
              deliveryStatus: "queued",
              attempts: 1,
              maxRetries: settings.maxRetries,
              createdAt: now,
              updatedAt: now,
            };
            const dispatchRes = await attemptDispatch(evt);
            evt.deliveryStatus = dispatchRes.ok ? "sent" : "failed";
            evt.lastError = dispatchRes.error;
            appendNotifications([evt]);
            notificationQueued = true;
          } finally {
            inFlightKeysRef.current.delete(eventKey);
          }
        }
      }

      return { ok: true, notificationQueued };
    },
    [
      currentUser,
      records,
      canTeacherMarkClass,
      settings,
      students,
      corrections,
      notifications,
      getClassLabel,
      persistRecords,
      persistCorrections,
      appendNotifications,
      attemptDispatch,
    ]
  );

  const retryNotification = useCallback(
    async (eventId: string) => {
      if (!currentUser || (currentUser.role !== "principal" && currentUser.role !== "office")) {
        return { ok: false, error: "Unauthorized to retry notifications." };
      }
      const target = notifications.find((n) => n.id === eventId);
      if (!target) return { ok: false, error: "Notification event not found." };
      if (target.deliveryStatus === "sent" || target.deliveryStatus === "delivered" || target.deliveryStatus === "read") {
        return { ok: false, error: "Notification already delivered; duplicate send prevented." };
      }
      if (target.attempts >= target.maxRetries) {
        return { ok: false, error: `Maximum retry limit (${target.maxRetries}) reached.` };
      }
      if (inFlightKeysRef.current.has(target.eventKey)) {
        return { ok: false, error: "Retry already in progress for this event." };
      }

      inFlightKeysRef.current.add(target.eventKey);
      try {
        const res = await attemptDispatch(target);
        const updatedAt = new Date().toISOString();
        updateNotificationById(eventId, (n) => ({
          ...n,
          attempts: n.attempts + 1,
          deliveryStatus: res.ok ? "sent" : "failed",
          lastError: res.error,
          updatedAt,
        }));
        return res;
      } finally {
        inFlightKeysRef.current.delete(target.eventKey);
      }
    },
    [currentUser, notifications, attemptDispatch, updateNotificationById]
  );

  const updateSettings = useCallback(
    (patch: Partial<AttendancePolicySettings>) => {
      if (currentUser?.role !== "principal") {
        return { ok: false, error: "Only the Principal can modify global WhatsApp & attendance settings." };
      }
      const next = { ...settings, ...patch };
      setSettings(next);
      writeStorage(KEYS.SETTINGS, next);
      return { ok: true };
    },
    [currentUser, settings]
  );

  const updateTemplate = useCallback(
    (type: AttendanceNotificationType, body: string) => {
      if (currentUser?.role !== "principal") {
        return { ok: false, error: "Only the Principal can modify WhatsApp templates." };
      }
      const next = {
        ...settings,
        templates: { ...settings.templates, [type]: body },
      };
      setSettings(next);
      writeStorage(KEYS.SETTINGS, next);
      return { ok: true };
    },
    [currentUser, settings]
  );

  const resetAttendanceData = useCallback(() => {
    setRecords(buildSeedRecords());
    setCorrections([]);
    setNotifications([]);
    setSettings(DEFAULT_ATTENDANCE_SETTINGS);
    Object.values(KEYS).forEach((k) => writeStorage(k, null));
  }, []);

  const value = useMemo<AttendanceContextValue>(
    () => ({
      records,
      corrections,
      notifications,
      settings,
      canTeacherMarkClass,
      saveClassAttendance,
      correctAttendanceRecord,
      retryNotification,
      updateSettings,
      updateTemplate,
      resetAttendanceData,
    }),
    [
      records,
      corrections,
      notifications,
      settings,
      canTeacherMarkClass,
      saveClassAttendance,
      correctAttendanceRecord,
      retryNotification,
      updateSettings,
      updateTemplate,
      resetAttendanceData,
    ]
  );

  return <AttendanceContext.Provider value={value}>{children}</AttendanceContext.Provider>;
}

export function useAttendance(): AttendanceContextValue {
  const ctx = useContext(AttendanceContext);
  if (!ctx) throw new Error("useAttendance must be used within AttendanceProvider.");
  return ctx;
}
