"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  CalendarCheck,
  ClipboardList,
  Clock,
  Library,
  Megaphone,
} from "lucide-react";
import {
  SCHOOL_ANNOUNCEMENTS,
  STUDENT_DATA,
  type AnnouncementItem,
} from "@/data/dashboard-data";
import { useAuth } from "@/context/auth-context";
import { cn } from "@/lib/utils";
import { StatCard } from "@/components/ui/stat-card";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { AnnouncementModal } from "@/components/shared/announcement-modal";

export function StudentDashboard() {
  const { currentUser } = useAuth();
  const [hwTab, setHwTab] = useState<"pending" | "completed">("pending");
  const [activeAnnouncement, setActiveAnnouncement] = useState<AnnouncementItem | null>(null);
  const [selectedResource, setSelectedResource] = useState<
    (typeof STUDENT_DATA.learningResources)[number] | null
  >(null);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium text-slate-500">
          Student Learning Portal · {currentUser?.gradeSection ?? "Grade 8-A"} ·{" "}
          {currentUser?.designation ?? "Roll No. 14"}
        </p>
        <h1 className="mt-0.5 text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">
          Welcome, {currentUser?.fullName ?? "Student"}
        </h1>
      </div>

      {/* Overview KPIs — clickable */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <StatCard
          label="Today's Classes"
          value={STUDENT_DATA.timetable.length}
          meta="1 current · 1 up next"
          icon={<Clock className="h-4 w-4" />}
          href="/student/timetable"
        />
        <StatCard
          label="Attendance"
          value={`${STUDENT_DATA.attendance.percentage}%`}
          meta={`${STUDENT_DATA.attendance.presentDays}/${STUDENT_DATA.attendance.totalDays} days`}
          icon={<CalendarCheck className="h-4 w-4" />}
          tone="success"
          href="/student/attendance"
        />
        <StatCard
          label="Pending Homework"
          value={STUDENT_DATA.pendingAssignments.length}
          meta="Active deadlines"
          icon={<ClipboardList className="h-4 w-4" />}
          tone="warning"
          href="/student/homework"
        />
        <StatCard
          label="Upcoming Exams"
          value={STUDENT_DATA.upcomingExams.length}
          meta="Starts 12 Jan"
          icon={<Award className="h-4 w-4" />}
          href="/student/examinations"
        />
        <StatCard
          label="Recent Average"
          value="85.5%"
          meta="Unit Test 2"
          icon={<Award className="h-4 w-4" />}
          tone="success"
          href="/student/results"
        />
        <StatCard
          label="Announcements"
          value={SCHOOL_ANNOUNCEMENTS.length}
          meta="School notices"
          icon={<Megaphone className="h-4 w-4" />}
          href="/student/announcements"
        />
      </div>

      {/* Timetable + Assignments (tabbed Pending/Completed) */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader
            title="Today's Timetable"
            subtitle="Daily schedule with current and upcoming periods highlighted"
            action={
              <Link
                href="/student/timetable"
                className="text-xs font-medium text-[#0f2942] hover:underline"
              >
                Full Week →
              </Link>
            }
          />
          <div className="divide-y divide-slate-100">
            {STUDENT_DATA.timetable.map((slot) => {
              const isCurrent = slot.status === "Current";
              const isUpNext = slot.status === "Up Next";

              return (
                <div
                  key={slot.period}
                  className={cn(
                    "flex flex-col justify-between gap-1.5 px-5 py-3.5 sm:flex-row sm:items-center",
                    isCurrent && "border-l-2 border-l-[#0d9488] bg-teal-50/50",
                    isUpNext && "border-l-2 border-l-[#0f2942] bg-slate-50/80"
                  )}
                >
                  <div className="flex items-start gap-3">
                    <span className="w-28 shrink-0 text-xs font-semibold text-slate-600 tabular-nums">
                      {slot.time}
                    </span>
                    <div>
                      <p className="text-sm font-medium text-slate-900">{slot.subject}</p>
                      <p className="text-xs text-slate-500">
                        {slot.teacher} · {slot.room}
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

        <Card className="lg:col-span-5">
          <CardHeader
            title="Assignments"
            subtitle="Track deadlines and completed work"
            action={
              <div className="inline-flex rounded-md border border-slate-200 bg-slate-50 p-0.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setHwTab("pending")}
                  className={cn(
                    "rounded px-2 py-1 font-medium cursor-pointer",
                    hwTab === "pending" ? "bg-white text-slate-900 shadow-xs" : "text-slate-500"
                  )}
                >
                  Pending ({STUDENT_DATA.pendingAssignments.length})
                </button>
                <button
                  type="button"
                  onClick={() => setHwTab("completed")}
                  className={cn(
                    "rounded px-2 py-1 font-medium cursor-pointer",
                    hwTab === "completed" ? "bg-white text-slate-900 shadow-xs" : "text-slate-500"
                  )}
                >
                  Completed ({STUDENT_DATA.completedAssignments.length})
                </button>
              </div>
            }
          />
          <div className="divide-y divide-slate-100">
            {hwTab === "pending"
              ? STUDENT_DATA.pendingAssignments.map((hw) => (
                  <div key={hw.title} className="px-5 py-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="neutral">{hw.subject}</Badge>
                      <Badge variant={hw.status === "In Progress" ? "info" : "warning"}>
                        {hw.status}
                      </Badge>
                    </div>
                    <p className="mt-1.5 text-xs font-semibold text-slate-900">{hw.title}</p>
                    <p className="mt-0.5 text-[11px] text-slate-500">Due {hw.due}</p>
                  </div>
                ))
              : STUDENT_DATA.completedAssignments.map((hw) => (
                  <div key={hw.title} className="px-5 py-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="neutral">{hw.subject}</Badge>
                      <Badge variant="success">{hw.status}</Badge>
                    </div>
                    <p className="mt-1.5 text-xs font-semibold text-slate-900">{hw.title}</p>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      Submitted {hw.submittedOn}
                    </p>
                  </div>
                ))}
          </div>
        </Card>
      </div>

      {/* Examinations & Results + Personal Attendance */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader
            title="Upcoming Examinations"
            subtitle="Schedules & exam halls"
          />
          <div className="divide-y divide-slate-100">
            {STUDENT_DATA.upcomingExams.map((ex) => (
              <div key={ex.subject} className="px-5 py-3.5">
                <p className="text-xs font-semibold text-slate-900">{ex.subject}</p>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  {ex.date} · {ex.time} · {ex.room}
                </p>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Recent Results"
            subtitle="Published assessment scores"
          />
          <div className="divide-y divide-slate-100">
            {STUDENT_DATA.recentResults.map((res) => (
              <div key={res.subject} className="flex items-center justify-between px-5 py-3">
                <div>
                  <p className="text-xs font-semibold text-slate-900">{res.subject}</p>
                  <p className="text-[11px] text-slate-500">{res.assessment}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs font-semibold text-slate-900 tabular-nums">{res.score}</p>
                  <Badge variant="success" className="mt-0.5">
                    {res.grade}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Attendance History"
            subtitle="Personal monthly record"
          />
          <CardBody className="space-y-3">
            {STUDENT_DATA.attendance.history.map((m) => (
              <div
                key={m.month}
                className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 px-3.5 py-2.5 text-xs"
              >
                <div>
                  <p className="font-semibold text-slate-900">{m.month}</p>
                  <p className="text-[11px] text-slate-500">
                    {m.present} of {m.total} days present
                  </p>
                </div>
                <Badge variant="success">{m.pct}%</Badge>
              </div>
            ))}
          </CardBody>
        </Card>
      </div>

      {/* Learning Resources (clickable preview) + Announcements (clickable) */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="Learning Resources"
            subtitle="Click a resource to view details"
            action={
              <Link
                href="/student/resources"
                className="text-xs font-medium text-[#0f2942] hover:underline"
              >
                All Resources →
              </Link>
            }
          />
          <div className="divide-y divide-slate-100">
            {STUDENT_DATA.learningResources.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setSelectedResource(r)}
                className="flex w-full items-center justify-between gap-3 px-5 py-3.5 text-left hover:bg-slate-50 cursor-pointer"
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <Library className="mt-0.5 h-4 w-4 shrink-0 text-[#0f2942]" />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-slate-900">{r.title}</p>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      {r.subject} · {r.type}
                    </p>
                  </div>
                </div>
                <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-300" />
              </button>
            ))}
          </div>
        </Card>

        <Card>
          <CardHeader
            title="School Announcements"
            subtitle="Click a notice to read full details"
          />
          <div className="divide-y divide-slate-100">
            {SCHOOL_ANNOUNCEMENTS.slice(0, 3).map((ann) => (
              <button
                key={ann.id}
                type="button"
                onClick={() => setActiveAnnouncement(ann)}
                className="flex w-full items-start justify-between gap-3 px-5 py-3.5 text-left hover:bg-slate-50 cursor-pointer"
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

      {/* Resource Preview Modal */}
      <Modal
        open={Boolean(selectedResource)}
        onClose={() => setSelectedResource(null)}
        title={selectedResource?.title ?? "Learning Resource"}
        subtitle={
          selectedResource
            ? `${selectedResource.subject} · ${selectedResource.type}`
            : undefined
        }
        size="sm"
      >
        {selectedResource ? (
          <div className="space-y-4">
            <p className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs leading-relaxed text-slate-700">
              {selectedResource.summary}
            </p>
            <p className="text-[11px] text-slate-500">
              Shared by <strong>{selectedResource.uploadedBy}</strong>. File downloads connect once backend storage is enabled in a later phase.
            </p>
            <div className="flex justify-end">
              <Button variant="outline" size="sm" onClick={() => setSelectedResource(null)}>
                Close
              </Button>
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
