"use client";

import React, { useMemo, useState } from "react";
import { RotateCcw } from "lucide-react";
import { useAuth } from "@/context/auth-context";
import { useAcademic } from "@/context/academic-context";
import { useAttendance } from "@/context/attendance-context";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { AttendanceDashboardView } from "./attendance-dashboard-view";
import { DailyAttendanceView } from "./daily-attendance-view";
import { AttendanceReportsView } from "./attendance-reports-view";
import { AttendanceSettingsView } from "./attendance-settings-view";
import { NotificationHistoryView } from "./notification-history-view";

export function AttendanceHub({
  mode,
}: {
  mode: "principal" | "teacher" | "parent" | "student";
}) {
  const { currentUser, activeChildId, setActiveChildId } = useAuth();
  const { students, classSections, getClassLabel } = useAcademic();
  const { corrections, canTeacherMarkClass, resetAttendanceData } = useAttendance();

  const [tab, setTab] = useState<string>(
    mode === "principal" ? "dashboard" : mode === "teacher" ? "marking" : "reports"
  );

  const teacherAllowedClassIds = useMemo(() => {
    if (mode !== "teacher") return undefined;
    return classSections.filter((c) => canTeacherMarkClass(c.id)).map((c) => c.id);
  }, [mode, classSections, canTeacherMarkClass]);

  const visibleCorrections = useMemo(() => {
    if (mode === "principal") return corrections;
    if (mode === "teacher") {
      return corrections.filter((c) => canTeacherMarkClass(c.classSectionId));
    }
    return [];
  }, [mode, corrections, canTeacherMarkClass]);

  if (mode === "parent") {
    const linkedIds = currentUser?.linkedStudentIds ?? [];
    const linkedStudents = students.filter((s) => linkedIds.includes(s.id));
    const selectedId = activeChildId && linkedIds.includes(activeChildId) ? activeChildId : linkedIds[0];
    return (
      <div className="space-y-5">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-medium text-slate-500">Read-Only Attendance · Linked Children Only</p>
            <h1 className="mt-0.5 text-xl font-semibold text-slate-900">Child Attendance</h1>
          </div>
          {linkedStudents.length > 1 ? (
            <div className="inline-flex flex-wrap rounded-lg border border-slate-200 bg-white p-1">
              {linkedStudents.map((child) => (
                <button
                  key={child.id}
                  type="button"
                  onClick={() => setActiveChildId(child.id)}
                  className={cn(
                    "rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors",
                    child.id === selectedId
                      ? "bg-[#0f2942] text-white"
                      : "text-slate-600 hover:bg-slate-100"
                  )}
                >
                  {child.fullName.split(" ")[0]} ({getClassLabel(child.classSectionId)})
                </button>
              ))}
            </div>
          ) : null}
        </div>
        <AttendanceReportsView scopedStudentId={selectedId} failClosedStudentScope />
      </div>
    );
  }

  if (mode === "student") {
    const selfStudent = students.find(
      (s) =>
        s.id === currentUser?.id ||
        s.linkedUserId === currentUser?.id ||
        (currentUser?.employeeOrStudentId && s.studentId === currentUser.employeeOrStudentId)
    );
    return (
      <div className="space-y-5">
        <div>
          <p className="text-xs font-medium text-slate-500">Read-Only Personal Attendance Record</p>
          <h1 className="mt-0.5 text-xl font-semibold text-slate-900">My Attendance</h1>
        </div>
        <AttendanceReportsView scopedStudentId={selfStudent?.id} failClosedStudentScope />
      </div>
    );
  }

  const tabs =
    mode === "principal"
      ? [
          { id: "dashboard", label: "Dashboard" },
          { id: "marking", label: "Daily Marking" },
          { id: "corrections", label: `Correction Audit (${corrections.length})` },
          { id: "reports", label: "Reports" },
          { id: "settings", label: "Zoya WhatsApp & Settings" },
          { id: "notifications", label: "Delivery History" },
        ]
      : [
          { id: "marking", label: "Daily Marking" },
          { id: "corrections", label: "Class Corrections" },
          { id: "reports", label: "Reports" },
        ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-medium text-slate-500">
            {mode === "principal"
              ? "School-wide Attendance & Existing Zoya WhatsApp Notifications"
              : "Assigned Class Attendance · Global WhatsApp Settings Restricted to Principal"}
          </p>
          <h1 className="mt-0.5 text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">
            Attendance Management
          </h1>
        </div>
        {mode === "principal" ? (
          <Button variant="outline" size="sm" onClick={resetAttendanceData}>
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Preview Data
          </Button>
        ) : null}
      </div>

      <div className="flex gap-1.5 overflow-x-auto border-b border-slate-200 pb-2.5">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={cn(
              "shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer",
              tab === t.id ? "bg-[#0f2942] text-white" : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "dashboard" ? <AttendanceDashboardView /> : null}
      {tab === "marking" ? <DailyAttendanceView mode={mode === "principal" ? "admin" : "teacher"} /> : null}
      {tab === "reports" ? (
        <AttendanceReportsView allowedClassIds={teacherAllowedClassIds} />
      ) : null}
      {tab === "settings" && mode === "principal" ? <AttendanceSettingsView /> : null}
      {tab === "notifications" && mode === "principal" ? <NotificationHistoryView /> : null}

      {tab === "corrections" ? (
        <Card>
          <CardHeader
            title="Attendance Correction History"
            subtitle="Complete audit trail of status edits with mandatory reasons"
          />
          {visibleCorrections.length === 0 ? (
            <p className="px-5 py-10 text-center text-xs text-slate-500">
              No attendance corrections recorded in your scope yet.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {visibleCorrections.map((c) => (
                <div key={c.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 text-xs">
                  <div>
                    <p className="font-semibold text-slate-900">
                      {c.studentName} · {getClassLabel(c.classSectionId)} ({c.date})
                    </p>
                    <p className="text-[11px] text-slate-600">
                      Reason: {c.reason} · By {c.correctedByName}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Badge variant="neutral">{c.previousStatus}</Badge>
                    <span className="text-slate-400">→</span>
                    <Badge variant="info">{c.newStatus}</Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      ) : null}
    </div>
  );
}
