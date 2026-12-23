"use client";

import React, { useMemo, useState } from "react";
import { Download, Printer } from "lucide-react";
import { useAcademic } from "@/context/academic-context";
import { useAttendance } from "@/context/attendance-context";
import { calculateAttendanceMetrics } from "@/types/attendance";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";

type ReportTab = "class" | "student" | "monthly" | "absences" | "late" | "low";

function csvCell(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${safe.replaceAll('"', '""')}"`;
}

export function AttendanceReportsView({
  scopedStudentId,
  failClosedStudentScope = false,
  allowedClassIds,
}: {
  scopedStudentId?: string;
  /** When true, zero rows are returned if scopedStudentId is undefined (prevents data leak). */
  failClosedStudentScope?: boolean;
  /** Optional class allowlist for Teacher role isolation. */
  allowedClassIds?: string[];
}) {
  const { academicYears, activeYear, classSections, students, getClassLabel } = useAcademic();
  const { records, settings } = useAttendance();

  const [tab, setTab] = useState<ReportTab>(failClosedStudentScope || scopedStudentId ? "student" : "class");
  const [yearFilter, setYearFilter] = useState(activeYear.id);
  const [query, setQuery] = useState("");
  const [startDate, setStartDate] = useState("2026-12-01");
  const [endDate, setEndDate] = useState("2026-12-31");

  const allowedSet = useMemo(
    () => (allowedClassIds ? new Set(allowedClassIds) : null),
    [allowedClassIds]
  );

  const rangeRecords = useMemo(() => {
    if (failClosedStudentScope && !scopedStudentId) return [];
    return records.filter((r) => {
      if (r.isDraft) return false;
      if (r.academicYearId !== yearFilter) return false;
      if (scopedStudentId && r.studentId !== scopedStudentId) return false;
      if (allowedSet && !allowedSet.has(r.classSectionId)) return false;
      if (startDate && r.date < startDate) return false;
      if (endDate && r.date > endDate) return false;
      return true;
    });
  }, [records, failClosedStudentScope, scopedStudentId, allowedSet, yearFilter, startDate, endDate]);

  const classSummary = useMemo(() => {
    return classSections
      .filter((c) => {
        if (c.academicYearId !== yearFilter) return false;
        if (allowedSet && !allowedSet.has(c.id)) return false;
        return true;
      })
      .map((c) => {
        const m = calculateAttendanceMetrics(rangeRecords.filter((r) => r.classSectionId === c.id));
        return { cls: c, ...m };
      });
  }, [classSections, yearFilter, allowedSet, rangeRecords]);

  const studentSummary = useMemo(() => {
    if (failClosedStudentScope && !scopedStudentId) return [];
    const q = query.trim().toLowerCase();
    return students
      .filter((s) => {
        if (scopedStudentId && s.id !== scopedStudentId) return false;
        if (allowedSet && !allowedSet.has(s.classSectionId)) return false;
        if (q && !s.fullName.toLowerCase().includes(q) && !s.studentId.toLowerCase().includes(q)) return false;
        return true;
      })
      .map((s) => {
        const m = calculateAttendanceMetrics(rangeRecords.filter((r) => r.studentId === s.id));
        return { stu: s, ...m };
      })
      .filter((row) => row.total > 0);
  }, [students, failClosedStudentScope, scopedStudentId, allowedSet, query, rangeRecords]);

  const monthlySummary = useMemo(() => {
    const grouped: Record<string, typeof rangeRecords> = {};
    for (const r of rangeRecords) {
      const month = r.date.slice(0, 7);
      if (!grouped[month]) grouped[month] = [];
      grouped[month].push(r);
    }
    return Object.entries(grouped)
      .sort(([a], [b]) => b.localeCompare(a))
      .map(([month, recs]) => ({ month, ...calculateAttendanceMetrics(recs) }));
  }, [rangeRecords]);

  const absenceRows = rangeRecords.filter((r) => r.status === "absent");
  const lateRows = rangeRecords.filter((r) => r.status === "late");
  const lowAttendanceRows = studentSummary.filter(
    (row) => row.percentage !== null && row.percentage < settings.lowAttendanceThresholdPct
  );

  const exportCsv = () => {
    const header = ["Student ID", "Student Name", "Class", "Present", "Absent", "Late", "Excused", "Attendance %"];
    const rows = studentSummary.map((r) => [
      r.stu.studentId,
      r.stu.fullName,
      getClassLabel(r.stu.classSectionId),
      String(r.present),
      String(r.absent),
      String(r.late),
      String(r.excused),
      r.percentage !== null ? `${r.percentage}%` : "N/A",
    ]);
    const csv = [header, ...rows].map((row) => row.map(csvCell).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `attendance-report-${startDate}-to-${endDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const isExternalScoped = failClosedStudentScope || Boolean(scopedStudentId);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select value={yearFilter} onChange={(e) => setYearFilter(e.target.value)} className="h-9 rounded-lg border border-slate-300 bg-white px-2.5">
            {academicYears.map((y) => (
              <option key={y.id} value={y.id}>Year: {y.label}</option>
            ))}
          </select>
          <input type="date" aria-label="Start date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="h-9 rounded-lg border border-slate-300 bg-white px-2.5" />
          <span className="text-slate-400">to</span>
          <input type="date" aria-label="End date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="h-9 rounded-lg border border-slate-300 bg-white px-2.5" />
          {!isExternalScoped ? (
            <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search student..." className="h-9 rounded-lg border border-slate-300 bg-white px-3" />
          ) : null}
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={exportCsv} disabled={studentSummary.length === 0}>
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </Button>
          <Button variant="outline" size="sm" onClick={() => window.print()}>
            <Printer className="h-3.5 w-3.5" />
            Print
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5 border-b border-slate-200 pb-2.5">
        {(isExternalScoped
          ? ([
              { id: "student", label: "Summary" },
              { id: "monthly", label: "Monthly" },
              { id: "absences", label: `Absence History (${absenceRows.length})` },
              { id: "late", label: `Late Arrivals (${lateRows.length})` },
            ] as const)
          : ([
              { id: "class", label: "Class-wise" },
              { id: "student", label: "Student-wise" },
              { id: "monthly", label: "Monthly Summary" },
              { id: "absences", label: `Absences (${absenceRows.length})` },
              { id: "late", label: `Late Arrivals (${lateRows.length})` },
              { id: "low", label: `Low Attendance (${lowAttendanceRows.length})` },
            ] as const)
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={cn(
              "rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer",
              tab === t.id ? "bg-[#0f2942] text-white" : "border border-slate-200 bg-white text-slate-600"
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      <Card>
        <CardHeader
          title="Attendance Report"
          subtitle={`${startDate} to ${endDate} · Excused absences excluded from attendance % penalty`}
        />
        <CardBody className="overflow-x-auto p-0">
          {tab === "class" ? (
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-100 bg-slate-50/70 text-[11px] uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3">Class</th>
                  <th className="px-5 py-3">Present</th>
                  <th className="px-5 py-3">Absent</th>
                  <th className="px-5 py-3">Late</th>
                  <th className="px-5 py-3">Excused</th>
                  <th className="px-5 py-3 text-right">Attendance %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {classSummary.length === 0 ? (
                  <tr><td colSpan={6} className="px-5 py-8 text-center text-slate-500">No classes found in selected scope.</td></tr>
                ) : (
                  classSummary.map((r) => (
                    <tr key={r.cls.id}>
                      <td className="px-5 py-3 font-semibold text-slate-900">{r.cls.grade}-{r.cls.section}</td>
                      <td className="px-5 py-3 tabular-nums text-emerald-700">{r.present}</td>
                      <td className="px-5 py-3 tabular-nums text-rose-700">{r.absent}</td>
                      <td className="px-5 py-3 tabular-nums text-amber-700">{r.late}</td>
                      <td className="px-5 py-3 tabular-nums text-sky-700">{r.excused}</td>
                      <td className="px-5 py-3 text-right font-semibold tabular-nums">
                        {r.percentage !== null ? `${r.percentage}%` : "N/A"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          ) : null}

          {tab === "monthly" ? (
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-100 bg-slate-50/70 text-[11px] uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3">Month</th>
                  <th className="px-5 py-3">Present</th>
                  <th className="px-5 py-3">Absent</th>
                  <th className="px-5 py-3">Late</th>
                  <th className="px-5 py-3">Excused</th>
                  <th className="px-5 py-3 text-right">Attendance %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {monthlySummary.length === 0 ? (
                  <tr><td colSpan={6} className="px-5 py-8 text-center text-slate-500">No records in selected date range.</td></tr>
                ) : (
                  monthlySummary.map((r) => (
                    <tr key={r.month}>
                      <td className="px-5 py-3 font-semibold text-slate-900">{r.month}</td>
                      <td className="px-5 py-3 tabular-nums text-emerald-700">{r.present}</td>
                      <td className="px-5 py-3 tabular-nums text-rose-700">{r.absent}</td>
                      <td className="px-5 py-3 tabular-nums text-amber-700">{r.late}</td>
                      <td className="px-5 py-3 tabular-nums text-sky-700">{r.excused}</td>
                      <td className="px-5 py-3 text-right font-semibold tabular-nums">
                        {r.percentage !== null ? `${r.percentage}%` : "N/A"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          ) : null}

          {tab === "student" || tab === "low" ? (
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-100 bg-slate-50/70 text-[11px] uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3">Student</th>
                  <th className="px-5 py-3">Class</th>
                  <th className="px-5 py-3">Present / Late</th>
                  <th className="px-5 py-3">Absent</th>
                  <th className="px-5 py-3">Excused</th>
                  <th className="px-5 py-3 text-right">Attendance %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(tab === "low" ? lowAttendanceRows : studentSummary).length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-8 text-center text-slate-500">
                      {tab === "low"
                        ? `No students below ${settings.lowAttendanceThresholdPct}% threshold.`
                        : "No attendance records available in your scope for this period."}
                    </td>
                  </tr>
                ) : (
                  (tab === "low" ? lowAttendanceRows : studentSummary).map((row) => (
                    <tr key={row.stu.id}>
                      <td className="px-5 py-3 font-semibold text-slate-900">{row.stu.fullName}</td>
                      <td className="px-5 py-3 text-slate-600">{getClassLabel(row.stu.classSectionId)}</td>
                      <td className="px-5 py-3 tabular-nums">{row.present} / {row.late}</td>
                      <td className="px-5 py-3 tabular-nums text-rose-700">{row.absent}</td>
                      <td className="px-5 py-3 tabular-nums text-sky-700">{row.excused}</td>
                      <td className="px-5 py-3 text-right">
                        <Badge
                          variant={
                            row.percentage !== null && row.percentage < settings.lowAttendanceThresholdPct
                              ? "danger"
                              : "success"
                          }
                        >
                          {row.percentage !== null ? `${row.percentage}%` : "N/A"}
                        </Badge>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          ) : null}

          {tab === "absences" || tab === "late" ? (
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-100 bg-slate-50/70 text-[11px] uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3">Date</th>
                  <th className="px-5 py-3">Student</th>
                  <th className="px-5 py-3">Class</th>
                  <th className="px-5 py-3">Remarks</th>
                  <th className="px-5 py-3 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(tab === "absences" ? absenceRows : lateRows).length === 0 ? (
                  <tr><td colSpan={5} className="px-5 py-8 text-center text-slate-500">None recorded.</td></tr>
                ) : (
                  (tab === "absences" ? absenceRows : lateRows).map((r) => {
                    const stu = students.find((s) => s.id === r.studentId);
                    return (
                      <tr key={r.id}>
                        <td className="px-5 py-3 tabular-nums text-slate-600">{r.date}</td>
                        <td className="px-5 py-3 font-semibold text-slate-900">{stu?.fullName ?? r.studentId}</td>
                        <td className="px-5 py-3 text-slate-600">{getClassLabel(r.classSectionId)}</td>
                        <td className="px-5 py-3 text-slate-500">{r.remarks ?? "—"}</td>
                        <td className="px-5 py-3 text-right">
                          <Badge variant={r.status === "absent" ? "danger" : "warning"}>{r.status}</Badge>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          ) : null}
        </CardBody>
      </Card>
    </div>
  );
}
