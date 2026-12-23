"use client";

import React, { useEffect, useMemo, useState } from "react";
import { CheckCheck, Eraser, Pencil, Save, Send } from "lucide-react";
import { useAcademic } from "@/context/academic-context";
import { useAuth } from "@/context/auth-context";
import { TODAY_ISO, useAttendance } from "@/context/attendance-context";
import { cn } from "@/lib/utils";
import type { AttendanceRecord, AttendanceStatus } from "@/types/attendance";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Modal } from "@/components/ui/modal";

export function DailyAttendanceView({
  mode = "admin",
}: {
  mode?: "admin" | "teacher";
}) {
  const { currentUser } = useAuth();
  const { activeYear, classSections, students, getClassLabel } = useAcademic();
  const {
    records,
    canTeacherMarkClass,
    saveClassAttendance,
    correctAttendanceRecord,
  } = useAttendance();

  const availableClasses = useMemo(() => {
    return classSections.filter((c) => {
      if (c.academicYearId !== activeYear.id) return false;
      return mode === "admin" ? true : canTeacherMarkClass(c.id);
    });
  }, [classSections, activeYear.id, mode, canTeacherMarkClass]);

  const [classId, setClassId] = useState(availableClasses[0]?.id ?? "");
  const [date, setDate] = useState(TODAY_ISO);
  const [draft, setDraft] = useState<Record<string, { status: AttendanceStatus | ""; remarks: string }>>({});
  const [saving, setSaving] = useState(false);
  const [banner, setBanner] = useState<{ tone: "ok" | "warn" | "err"; text: string } | null>(null);

  const [correctTarget, setCorrectTarget] = useState<AttendanceRecord | null>(null);
  const [correctStatus, setCorrectStatus] = useState<AttendanceStatus>("present");
  const [correctReason, setCorrectReason] = useState("");

  useEffect(() => {
    if (!classId && availableClasses[0]) setClassId(availableClasses[0].id);
  }, [classId, availableClasses]);

  const classStudents = useMemo(
    () => students.filter((s) => s.classSectionId === classId && s.status !== "transferred"),
    [students, classId]
  );

  // Sync draft state from saved records whenever class or date changes
  useEffect(() => {
    const next: Record<string, { status: AttendanceStatus | ""; remarks: string }> = {};
    for (const s of classStudents) {
      const existing = records.find((r) => r.id === `${s.id}|${classId}|${date}`);
      next[s.id] = {
        status: existing?.status ?? "",
        remarks: existing?.remarks ?? "",
      };
    }
    setDraft(next);
    setBanner(null);
  }, [classId, date, classStudents, records]);

  const submittedCount = classStudents.filter((s) => {
    const r = records.find((rec) => rec.id === `${s.id}|${classId}|${date}`);
    return r && !r.isDraft;
  }).length;
  const isSubmitted = classStudents.length > 0 && submittedCount === classStudents.length;

  const markAllPresent = () => {
    const next: typeof draft = { ...draft };
    for (const s of classStudents) {
      const saved = records.find((r) => r.id === `${s.id}|${classId}|${date}`);
      if (saved && !saved.isDraft) continue;
      next[s.id] = { status: "present", remarks: draft[s.id]?.remarks ?? "" };
    }
    setDraft(next);
  };

  const clearSelection = () => {
    const next: typeof draft = { ...draft };
    for (const s of classStudents) {
      const saved = records.find((r) => r.id === `${s.id}|${classId}|${date}`);
      if (saved && !saved.isDraft) continue;
      next[s.id] = { status: "", remarks: "" };
    }
    setDraft(next);
  };

  const handleSave = async (isDraft: boolean) => {
    const entries = classStudents
      .filter((s) => draft[s.id]?.status)
      .map((s) => ({
        studentId: s.id,
        status: draft[s.id].status as AttendanceStatus,
        remarks: draft[s.id].remarks,
      }));

    if (entries.length === 0) {
      setBanner({ tone: "err", text: "Please select an attendance status for at least one student." });
      return;
    }

    setSaving(true);
    const res = await saveClassAttendance({
      classSectionId: classId,
      date,
      entries,
      isDraft,
    });
    setSaving(false);

    if (!res.ok) {
      setBanner({ tone: "err", text: res.error ?? "Failed to save attendance." });
      return;
    }

    if (isDraft) {
      setBanner({
        tone: "ok",
        text: `Draft saved for ${res.savedCount} student(s).${res.skippedSubmitted > 0 ? ` (${res.skippedSubmitted} submitted record(s) locked.)` : ""} Zero parent notifications queued.`,
      });
    } else if (res.savedCount === 0 && res.skippedSubmitted > 0) {
      setBanner({
        tone: "warn",
        text: `All ${res.skippedSubmitted} selected record(s) are already submitted. Use the Correct button to make audited updates.`,
      });
    } else if (res.failedDeliveries > 0) {
      setBanner({
        tone: "warn",
        text: `Attendance saved safely for ${res.savedCount} student(s). ${res.queuedEvents} Zoya notification(s) recorded (${res.failedDeliveries} failed because WhatsApp Business Platform is not connected). ${res.duplicatesSkipped} duplicate(s) skipped.`,
      });
    } else {
      setBanner({
        tone: "ok",
        text: `Attendance submitted for ${res.savedCount} student(s). ${res.queuedEvents} notification(s) processed; ${res.duplicatesSkipped} duplicate(s) skipped.`,
      });
    }
  };

  const statuses: AttendanceStatus[] = ["present", "absent", "late", "excused"];

  if (!currentUser) return null;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Select class"
            value={classId}
            onChange={(e) => setClassId(e.target.value)}
            className="h-9 rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium"
          >
            {availableClasses.map((c) => (
              <option key={c.id} value={c.id}>{c.grade}-{c.section}</option>
            ))}
          </select>
          <input
            type="date"
            aria-label="Select attendance date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="h-9 rounded-lg border border-slate-300 bg-white px-3 text-xs"
          />
          <Badge variant={isSubmitted ? "success" : "warning"}>
            {isSubmitted ? "Submitted" : `${submittedCount}/${classStudents.length} submitted`}
          </Badge>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" disabled={isSubmitted || classStudents.length === 0} onClick={markAllPresent}>
            <CheckCheck className="h-3.5 w-3.5" />
            Mark All Present
          </Button>
          <Button variant="outline" size="sm" disabled={isSubmitted || classStudents.length === 0} onClick={clearSelection}>
            <Eraser className="h-3.5 w-3.5" />
            Clear
          </Button>
        </div>
      </div>

      {banner ? (
        <div
          className={cn(
            "rounded-lg border px-4 py-2.5 text-xs font-medium",
            banner.tone === "ok"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : banner.tone === "warn"
              ? "border-amber-200 bg-amber-50 text-amber-900"
              : "border-rose-200 bg-rose-50 text-rose-700"
          )}
        >
          {banner.text}
        </div>
      ) : null}

      <Card>
        <CardHeader
          title={`Daily Attendance — ${getClassLabel(classId)}`}
          subtitle={`${date} · Excused absences never penalize attendance percentage. Submitting saves atomically before Zoya notifications.`}
        />
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3">Student</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Remarks</th>
                <th className="px-5 py-3 text-right">Correction</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {classStudents.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-5 py-10 text-center text-slate-500">
                    No active students enrolled in this class section.
                  </td>
                </tr>
              ) : (
                classStudents.map((stu) => {
                  const saved = records.find((r) => r.id === `${stu.id}|${classId}|${date}`);
                  const isLockedSubmitted = Boolean(saved && !saved.isDraft);
                  const currentStatus = draft[stu.id]?.status ?? "";
                  return (
                    <tr key={stu.id} className="hover:bg-slate-50/50">
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-slate-900">{stu.fullName}</p>
                        <p className="text-[11px] text-slate-500">
                          Roll {stu.rollNumber} · <span className="font-mono">{stu.studentId}</span>
                        </p>
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="inline-flex flex-wrap gap-1">
                          {statuses.map((st) => {
                            const active = currentStatus === st;
                            return (
                              <button
                                key={st}
                                type="button"
                                disabled={isLockedSubmitted}
                                onClick={() =>
                                  setDraft((p) => ({
                                    ...p,
                                    [stu.id]: { status: st, remarks: p[stu.id]?.remarks ?? "" },
                                  }))
                                }
                                className={cn(
                                  "rounded-md border px-2.5 py-1 text-[11px] font-medium capitalize transition-colors disabled:opacity-65 disabled:cursor-not-allowed cursor-pointer",
                                  active && st === "present"
                                    ? "border-emerald-600 bg-emerald-600 text-white"
                                    : active && st === "absent"
                                    ? "border-rose-600 bg-rose-600 text-white"
                                    : active && st === "late"
                                    ? "border-amber-600 bg-amber-600 text-white"
                                    : active && st === "excused"
                                    ? "border-sky-600 bg-sky-600 text-white"
                                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                                )}
                              >
                                {st}
                              </button>
                            );
                          })}
                        </div>
                      </td>
                      <td className="px-5 py-3.5">
                        <input
                          value={draft[stu.id]?.remarks ?? ""}
                          onChange={(e) =>
                            setDraft((p) => ({
                              ...p,
                              [stu.id]: { status: p[stu.id]?.status ?? "", remarks: e.target.value },
                            }))
                          }
                          placeholder="Optional remark"
                          className="h-8 w-full min-w-[160px] rounded border border-slate-200 px-2.5 text-xs"
                        />
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        {saved && !saved.isDraft ? (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setCorrectTarget(saved);
                              setCorrectStatus(saved.status === "absent" ? "present" : "absent");
                              setCorrectReason("");
                            }}
                          >
                            <Pencil className="h-3 w-3" />
                            Correct
                          </Button>
                        ) : (
                          <span className="text-[11px] text-slate-400">
                            {saved?.isDraft ? "Draft" : "Unsaved"}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 px-5 py-3.5">
          <Button variant="outline" size="sm" disabled={saving || isSubmitted || classStudents.length === 0} onClick={() => handleSave(true)}>
            <Save className="h-3.5 w-3.5" />
            Save Draft
          </Button>
          <Button size="sm" disabled={saving || isSubmitted || classStudents.length === 0} onClick={() => handleSave(false)}>
            <Send className="h-3.5 w-3.5" />
            {saving ? "Saving..." : isSubmitted ? "Already Submitted" : "Submit Attendance"}
          </Button>
        </div>
      </Card>

      {/* Audited Correction Modal */}
      <Modal
        open={Boolean(correctTarget)}
        onClose={() => setCorrectTarget(null)}
        title="Correct Submitted Attendance"
        subtitle={correctTarget ? `${correctTarget.date} · Current status: ${correctTarget.status}` : undefined}
        size="sm"
      >
        {correctTarget ? (
          <div className="space-y-3 text-xs">
            <div>
              <label className="font-medium text-slate-700">New Status</label>
              <select
                value={correctStatus}
                onChange={(e) => setCorrectStatus(e.target.value as AttendanceStatus)}
                className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5"
              >
                <option value="present">Present</option>
                <option value="absent">Absent</option>
                <option value="late">Late</option>
                <option value="excused">Excused</option>
              </select>
            </div>
            <div>
              <label className="font-medium text-slate-700">Reason for Correction *</label>
              <textarea
                rows={2}
                required
                value={correctReason}
                onChange={(e) => setCorrectReason(e.target.value)}
                placeholder="Required for audit trail..."
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </div>
            <p className="text-[11px] text-slate-500">
              If changed from Absent/Late and correction notifications are enabled, Zoya queues a correction message.
            </p>
            <div className="flex justify-end gap-2 pt-1">
              <Button variant="outline" size="sm" onClick={() => setCorrectTarget(null)}>Cancel</Button>
              <Button
                size="sm"
                onClick={async () => {
                  const res = await correctAttendanceRecord({
                    recordId: correctTarget.id,
                    newStatus: correctStatus,
                    reason: correctReason,
                  });
                  setBanner({
                    tone: res.ok ? "ok" : "err",
                    text: res.ok
                      ? `Attendance corrected to '${correctStatus}'.${res.notificationQueued ? " Zoya correction notification logged." : ""}`
                      : res.error ?? "Correction failed.",
                  });
                  setCorrectTarget(null);
                }}
              >
                Confirm Correction
              </Button>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
