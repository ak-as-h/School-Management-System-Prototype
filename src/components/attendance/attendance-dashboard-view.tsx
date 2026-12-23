"use client";

import React, { useMemo, useState } from "react";
import { AlertCircle, CalendarCheck, Clock, ShieldCheck, UserCheck, Users, UserX } from "lucide-react";
import { useAcademic } from "@/context/academic-context";
import { TODAY_ISO, useAttendance } from "@/context/attendance-context";
import { calculateAttendanceMetrics, type AttendanceStatus } from "@/types/attendance";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { StatCard } from "@/components/ui/stat-card";

export function AttendanceDashboardView() {
  const { academicYears, activeYear, classSections, students, getClassLabel } = useAcademic();
  const { records, corrections } = useAttendance();

  const [dateFilter, setDateFilter] = useState(TODAY_ISO);
  const [yearFilter, setYearFilter] = useState(activeYear.id);
  const [classFilter, setClassFilter] = useState("all");
  const [sectionFilter, setSectionFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<"all" | AttendanceStatus>("all");

  const activeClasses = useMemo(
    () =>
      classSections.filter(
        (c) =>
          c.academicYearId === yearFilter &&
          (classFilter === "all" || c.grade === classFilter) &&
          (sectionFilter === "all" || c.section === sectionFilter)
      ),
    [classSections, yearFilter, classFilter, sectionFilter]
  );

  const scopedStudents = useMemo(() => {
    const classIds = new Set(activeClasses.map((c) => c.id));
    return students.filter((s) => classIds.has(s.classSectionId) && s.status !== "transferred");
  }, [students, activeClasses]);

  const filteredRecords = useMemo(() => {
    const classIds = new Set(activeClasses.map((c) => c.id));
    return records.filter((r) => {
      if (r.academicYearId !== yearFilter) return false;
      if (dateFilter && r.date !== dateFilter) return false;
      if (!classIds.has(r.classSectionId)) return false;
      if (statusFilter !== "all" && r.status !== statusFilter) return false;
      return true;
    });
  }, [records, yearFilter, dateFilter, activeClasses, statusFilter]);

  const stats = useMemo(() => calculateAttendanceMetrics(filteredRecords), [filteredRecords]);

  const incompleteClasses = useMemo(() => {
    return activeClasses.filter((cls) => {
      const hasSubmitted = records.some(
        (r) => r.classSectionId === cls.id && r.date === dateFilter && !r.isDraft
      );
      return !hasSubmitted;
    });
  }, [activeClasses, records, dateFilter]);

  const uniqueGrades = Array.from(
    new Set(classSections.filter((c) => c.academicYearId === yearFilter).map((c) => c.grade))
  );
  const uniqueSections = Array.from(
    new Set(classSections.filter((c) => c.academicYearId === yearFilter).map((c) => c.section))
  );

  return (
    <div className="space-y-5">
      {/* Filters */}
      <Card>
        <CardBody className="flex flex-wrap items-center gap-2.5 py-3">
          <input
            type="date"
            aria-label="Filter by date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-xs"
          />
          <select value={yearFilter} onChange={(e) => setYearFilter(e.target.value)} className="h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-xs">
            {academicYears.map((y) => <option key={y.id} value={y.id}>Year: {y.label}</option>)}
          </select>
          <select value={classFilter} onChange={(e) => setClassFilter(e.target.value)} className="h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-xs">
            <option value="all">All Classes</option>
            {uniqueGrades.map((g) => <option key={g} value={g}>{g}</option>)}
          </select>
          <select value={sectionFilter} onChange={(e) => setSectionFilter(e.target.value)} className="h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-xs">
            <option value="all">All Sections</option>
            {uniqueSections.map((s) => <option key={s} value={s}>Sec {s}</option>)}
          </select>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as "all" | AttendanceStatus)} className="h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-xs">
            <option value="all">All Statuses</option>
            <option value="present">Present</option>
            <option value="absent">Absent</option>
            <option value="late">Late</option>
            <option value="excused">Excused</option>
          </select>
        </CardBody>
      </Card>

      {/* Dynamically calculated KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <StatCard label="Total Students" value={scopedStudents.length} meta="In selected scope" icon={<Users className="h-4 w-4" />} />
        <StatCard label="Present" value={stats.present} meta={`On ${dateFilter}`} icon={<UserCheck className="h-4 w-4" />} tone="success" />
        <StatCard label="Absent" value={stats.absent} meta="Unexcused absences" icon={<UserX className="h-4 w-4" />} tone="danger" />
        <StatCard label="Late Arrivals" value={stats.late} meta="Counted as attended" icon={<Clock className="h-4 w-4" />} tone="warning" />
        <StatCard label="Excused" value={stats.excused} meta="Excluded from % calc" icon={<ShieldCheck className="h-4 w-4" />} />
        <StatCard
          label="Attendance %"
          value={stats.percentage !== null ? `${stats.percentage}%` : "N/A"}
          meta={`${stats.countable} countable records`}
          icon={<CalendarCheck className="h-4 w-4" />}
          tone={stats.percentage === null ? "default" : stats.percentage >= 90 ? "success" : "warning"}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader
            title={`Classes Pending Attendance (${incompleteClasses.length})`}
            subtitle={`No submitted attendance found for ${dateFilter}`}
          />
          {incompleteClasses.length === 0 ? (
            <div className="px-5 py-8 text-center text-xs text-emerald-700">
              All classes in the selected scope have submitted attendance.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {incompleteClasses.map((cls) => (
                <div key={cls.id} className="flex items-center justify-between px-5 py-3 text-xs">
                  <div>
                    <p className="font-semibold text-slate-900">{cls.grade}-{cls.section}</p>
                    <p className="text-[11px] text-slate-500">{cls.room}</p>
                  </div>
                  <Badge variant="warning">
                    <AlertCircle className="h-3 w-3" />
                    Incomplete
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader
            title="Recent Attendance Activity"
            subtitle="Submitted records and logged corrections"
          />
          <div className="divide-y divide-slate-100">
            {corrections.slice(0, 3).map((cor) => (
              <div key={cor.id} className="flex items-center justify-between gap-3 bg-amber-50/40 px-5 py-3 text-xs">
                <div>
                  <p className="font-semibold text-slate-900">
                    Corrected: {cor.studentName} ({getClassLabel(cor.classSectionId)})
                  </p>
                  <p className="text-[11px] text-slate-600">
                    {cor.previousStatus} → {cor.newStatus} · {cor.reason}
                  </p>
                </div>
                <Badge variant="warning">{cor.date}</Badge>
              </div>
            ))}
            {filteredRecords.slice(0, 5).map((r) => {
              const stu = students.find((s) => s.id === r.studentId);
              return (
                <div key={r.id} className="flex items-center justify-between gap-3 px-5 py-3 text-xs">
                  <div>
                    <p className="font-medium text-slate-900">
                      {stu?.fullName ?? r.studentId} · {getClassLabel(r.classSectionId)}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Marked by {r.markedByName} {r.isDraft ? "(Draft)" : ""}
                    </p>
                  </div>
                  <Badge
                    className="capitalize"
                    variant={
                      r.status === "present"
                        ? "success"
                        : r.status === "absent"
                        ? "danger"
                        : r.status === "late"
                        ? "warning"
                        : "info"
                    }
                  >
                    {r.status}
                  </Badge>
                </div>
              );
            })}
            {filteredRecords.length === 0 ? (
              <p className="px-5 py-8 text-center text-xs text-slate-500">
                No attendance records match the current date/filters.
              </p>
            ) : null}
          </div>
        </Card>
      </div>
    </div>
  );
}
