"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CalendarCheck,
  ClipboardList,
  Clock,
  FileSpreadsheet,
  School,
  Users,
} from "lucide-react";
import {
  SCHOOL_ANNOUNCEMENTS,
  TEACHER_DATA,
  type AnnouncementItem,
  type TeacherClassDetail,
} from "@/data/dashboard-data";
import { useAuth } from "@/context/auth-context";
import { cn } from "@/lib/utils";
import { StatCard } from "@/components/ui/stat-card";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { MiniBarChart, ProgressBar } from "@/components/ui/progress-bar";
import { AnnouncementModal } from "@/components/shared/announcement-modal";

export function TeacherDashboard() {
  const { currentUser } = useAuth();
  const [selectedClass, setSelectedClass] = useState<TeacherClassDetail | null>(null);
  const [classFilter, setClassFilter] = useState<string>("All");
  const [activeAnnouncement, setActiveAnnouncement] = useState<AnnouncementItem | null>(null);

  const totalStudents = TEACHER_DATA.assignedClasses.reduce(
    (sum, c) => sum + c.studentsCount,
    0
  );

  const filteredStudents = useMemo(() => {
    if (classFilter === "All") return TEACHER_DATA.authorizedStudents;
    return TEACHER_DATA.authorizedStudents.filter((s) => s.className === classFilter);
  }, [classFilter]);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium text-slate-500">
          Faculty Workspace · {currentUser?.department ?? "Academic Department"}
        </p>
        <h1 className="mt-0.5 text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">
          Welcome, {currentUser?.fullName ?? "Teacher"}
        </h1>
      </div>

      {/* Overview KPIs — clickable */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Assigned Classes"
          value={TEACHER_DATA.assignedClasses.length}
          meta="Click a class below for details"
          icon={<School className="h-4 w-4" />}
          href="/teacher/classes"
        />
        <StatCard
          label="Assigned Subjects"
          value={TEACHER_DATA.assignedSubjects.length}
          meta="Mathematics & Applied Algebra"
          icon={<BookOpen className="h-4 w-4" />}
          href="/teacher/classes"
        />
        <StatCard
          label="Students Under You"
          value={totalStudents}
          meta="Authorized assigned rosters only"
          icon={<Users className="h-4 w-4" />}
          href="/teacher/students"
        />
        <StatCard
          label="Attendance Status"
          value={`${TEACHER_DATA.attendanceOverview.markedToday} / ${TEACHER_DATA.attendanceOverview.totalClasses}`}
          meta={`1 class pending · ${TEACHER_DATA.attendanceOverview.weeklyAvg}% weekly avg`}
          icon={<CalendarCheck className="h-4 w-4" />}
          tone="warning"
          href="/teacher/attendance"
        />
        <StatCard
          label="Today's Periods"
          value={TEACHER_DATA.timetable.length}
          meta="1 current · 1 up next"
          icon={<Clock className="h-4 w-4" />}
          href="/teacher/classes"
        />
        <StatCard
          label="Pending Assignments"
          value={TEACHER_DATA.pendingAssignments.length}
          meta="Submissions in progress"
          icon={<ClipboardList className="h-4 w-4" />}
          tone="warning"
          href="/teacher/homework"
        />
        <StatCard
          label="Upcoming Examinations"
          value={TEACHER_DATA.upcomingExams.length}
          meta="Unit Test 3 starts 12 Jan"
          icon={<FileSpreadsheet className="h-4 w-4" />}
          href="/teacher/examinations"
        />
      </div>

      {/* My Classes (interactive) + Today's Schedule */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader
            title="My Classes"
            subtitle="Select a class to inspect roster summary & metrics"
            action={
              <Link
                href="/teacher/classes"
                className="text-xs font-medium text-[#0f2942] hover:underline"
              >
                All Classes →
              </Link>
            }
          />
          <div className="divide-y divide-slate-100">
            {TEACHER_DATA.assignedClasses.map((cls) => (
              <button
                key={cls.className}
                type="button"
                onClick={() => setSelectedClass(cls)}
                className="group flex w-full flex-col gap-2 px-5 py-4 text-left transition-colors hover:bg-slate-50 cursor-pointer"
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-slate-900 group-hover:text-[#0f2942]">
                      {cls.className}
                    </span>
                    <Badge variant="neutral">{cls.role}</Badge>
                  </div>
                  <ArrowRight className="h-4 w-4 text-slate-300 group-hover:text-[#0f2942]" />
                </div>
                <p className="text-xs text-slate-600">
                  {cls.subject} · {cls.room}
                </p>
                <div className="flex items-center justify-between text-[11px] text-slate-500">
                  <span>{cls.studentsCount} students</span>
                  <span>
                    Attendance:{" "}
                    <strong
                      className={
                        cls.attendanceToday === "Pending"
                          ? "text-amber-700"
                          : "text-emerald-700"
                      }
                    >
                      {cls.attendanceToday}
                    </strong>
                  </span>
                </div>
              </button>
            ))}
          </div>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader
            title="Today's Schedule"
            subtitle="Current and upcoming periods are highlighted"
          />
          <div className="divide-y divide-slate-100">
            {TEACHER_DATA.timetable.map((slot) => {
              const isCurrent = slot.status === "Current";
              const isUpNext = slot.status === "Up Next";

              return (
                <div
                  key={slot.period}
                  className={cn(
                    "flex flex-col justify-between gap-2 px-5 py-3.5 sm:flex-row sm:items-center",
                    isCurrent && "border-l-2 border-l-[#0d9488] bg-teal-50/50",
                    isUpNext && "border-l-2 border-l-[#0f2942] bg-slate-50/80"
                  )}
                >
                  <div className="flex items-start gap-3">
                    <span className="w-28 shrink-0 text-xs font-semibold text-slate-700 tabular-nums">
                      {slot.time}
                    </span>
                    <div>
                      <p className="text-sm font-medium text-slate-900">
                        {slot.subject} — {slot.className}
                      </p>
                      <p className="text-xs text-slate-500">
                        {slot.period} · {slot.room}
                      </p>
                    </div>
                  </div>
                  <Badge
                    variant={
                      slot.status === "Completed"
                        ? "success"
                        : isCurrent
                        ? "info"
                        : isUpNext
                        ? "navy"
                        : "neutral"
                    }
                  >
                    {slot.status}
                  </Badge>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      {/* Attendance Summary + Academic Activities */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader
            title="Class-wise Attendance"
            subtitle="Today's completion and weekly average"
            action={
              <Link href="/teacher/attendance">
                <Button variant="outline" size="sm">
                  Mark Attendance
                </Button>
              </Link>
            }
          />
          <CardBody className="space-y-4">
            {TEACHER_DATA.assignedClasses.map((cls) => (
              <div key={cls.className} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-700">{cls.className}</span>
                  <span className="font-semibold text-slate-900 tabular-nums">
                    {cls.attendancePct}%
                  </span>
                </div>
                <ProgressBar value={cls.attendancePct} barClassName="bg-[#0d9488]" />
              </div>
            ))}
            <MiniBarChart
              data={TEACHER_DATA.performance}
              barColorClass="bg-[#0f2942]"
              maxOverride={100}
            />
          </CardBody>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader
            title="Academic Activities"
            subtitle="Pending assignments, upcoming assessments, and exam tasks"
            action={
              <Link
                href="/teacher/homework"
                className="text-xs font-medium text-[#0f2942] hover:underline"
              >
                Homework →
              </Link>
            }
          />
          <CardBody className="grid gap-5 md:grid-cols-2">
            <div>
              <p className="text-xs font-semibold text-slate-800">Pending Assignments</p>
              <div className="mt-2 divide-y divide-slate-100 rounded-lg border border-slate-200">
                {TEACHER_DATA.pendingAssignments.map((hw) => (
                  <div key={hw.title} className="px-3 py-2.5">
                    <p className="text-xs font-semibold text-slate-900">{hw.title}</p>
                    <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500">
                      <span>
                        {hw.className} · Due {hw.dueDate}
                      </span>
                      <Badge variant="neutral">{hw.submissions}</Badge>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="space-y-4">
              <div>
                <p className="text-xs font-semibold text-slate-800">Upcoming Examinations</p>
                <div className="mt-2 space-y-2">
                  {TEACHER_DATA.upcomingExams.map((ex) => (
                    <div
                      key={ex.subject}
                      className="rounded-lg border border-slate-200 bg-slate-50 p-2.5"
                    >
                      <p className="text-xs font-semibold text-slate-900">{ex.subject}</p>
                      <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500">
                        <span>
                          {ex.className} · {ex.date}
                        </span>
                        <Badge variant="info">{ex.status}</Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-800">Examination Tasks</p>
                <ul className="mt-2 space-y-1.5 text-xs text-slate-600">
                  {TEACHER_DATA.examTasks.map((t) => (
                    <li key={t.task} className="flex items-center justify-between gap-2">
                      <span className="truncate">{t.task}</span>
                      <span className="shrink-0 text-[11px] text-amber-700 font-medium">
                        {t.due}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </CardBody>
        </Card>
      </div>

      {/* Student Overview + Announcements */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader
            title="Student Overview"
            subtitle="Authorized academic snapshot for assigned classes only"
            action={
              <select
                aria-label="Filter by class"
                value={classFilter}
                onChange={(e) => setClassFilter(e.target.value)}
                className="h-8 rounded-md border border-slate-300 bg-white px-2.5 text-xs focus:border-[#0f2942] focus:outline-none"
              >
                <option value="All">All Assigned Classes</option>
                {TEACHER_DATA.assignedClasses.map((c) => (
                  <option key={c.className} value={c.className}>
                    {c.className}
                  </option>
                ))}
              </select>
            }
          />
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3">Student</th>
                  <th className="px-5 py-3">Class</th>
                  <th className="px-5 py-3">Attendance</th>
                  <th className="px-5 py-3">Avg</th>
                  <th className="px-5 py-3">Remark</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredStudents.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/60">
                    <td className="px-5 py-3">
                      <p className="text-xs font-semibold text-slate-900">{s.name}</p>
                      <p className="font-mono text-[11px] text-slate-400">{s.id}</p>
                    </td>
                    <td className="px-5 py-3 text-xs text-slate-600">{s.className}</td>
                    <td className="px-5 py-3 text-xs text-slate-600 tabular-nums">{s.attendance}</td>
                    <td className="px-5 py-3 text-xs font-semibold text-slate-900 tabular-nums">
                      {s.average}
                    </td>
                    <td className="px-5 py-3 text-xs text-slate-500">{s.remark}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader
            title="Announcements"
            subtitle="Click an announcement to read full details"
          />
          <div className="divide-y divide-slate-100">
            {SCHOOL_ANNOUNCEMENTS.map((ann) => (
              <button
                key={ann.id}
                type="button"
                onClick={() => setActiveAnnouncement(ann)}
                className="flex w-full items-start justify-between gap-3 px-5 py-3.5 text-left transition-colors hover:bg-slate-50 cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <Badge variant="neutral">{ann.category}</Badge>
                    <span className="text-[11px] text-slate-400">{ann.date}</span>
                  </div>
                  <p className="mt-1 truncate text-xs font-semibold text-slate-900">
                    {ann.title}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500">{ann.summary}</p>
                </div>
                <ArrowRight className="mt-2 h-3.5 w-3.5 shrink-0 text-slate-300" />
              </button>
            ))}
          </div>
        </Card>
      </div>

      {/* Class Details Modal */}
      <Modal
        open={Boolean(selectedClass)}
        onClose={() => setSelectedClass(null)}
        title={selectedClass ? `${selectedClass.className} — ${selectedClass.subject}` : "Class Details"}
        subtitle={selectedClass ? `${selectedClass.role} · ${selectedClass.room}` : undefined}
        size="md"
      >
        {selectedClass ? (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <p className="text-[11px] text-slate-500">Students</p>
                <p className="mt-1 text-lg font-semibold text-slate-900 tabular-nums">
                  {selectedClass.studentsCount}
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <p className="text-[11px] text-slate-500">Attendance</p>
                <p className="mt-1 text-lg font-semibold text-emerald-700 tabular-nums">
                  {selectedClass.attendancePct}%
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <p className="text-[11px] text-slate-500">Avg Score</p>
                <p className="mt-1 text-lg font-semibold text-slate-900 tabular-nums">
                  {selectedClass.avgScore}%
                </p>
              </div>
            </div>

            <div>
              <p className="mb-2 text-xs font-semibold text-slate-800">
                Sample Student Roster Preview
              </p>
              <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
                {selectedClass.rosterPreview.map((st) => (
                  <div
                    key={st.rollNo}
                    className="flex items-center justify-between px-3.5 py-2.5 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-slate-900">{st.name}</p>
                      <p className="text-[11px] text-slate-500">Roll No. {st.rollNo}</p>
                    </div>
                    <div className="text-right tabular-nums">
                      <p className="font-medium text-slate-800">{st.avgScore}% avg</p>
                      <p className="text-[11px] text-emerald-700">{st.attendance}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-3">
              <Link href="/teacher/attendance" onClick={() => setSelectedClass(null)}>
                <Button variant="outline" size="sm">
                  Open Attendance
                </Button>
              </Link>
              <Link href="/teacher/homework" onClick={() => setSelectedClass(null)}>
                <Button size="sm">Manage Homework</Button>
              </Link>
            </div>
          </div>
        ) : null}
      </Modal>

      <AnnouncementModal
        announcement={activeAnnouncement}
        onClose={() => setActiveAnnouncement(null)}
      />
    </div>
  );
}
