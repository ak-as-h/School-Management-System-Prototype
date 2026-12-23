"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  CalendarCheck,
  CheckCircle2,
  ClipboardList,
  Megaphone,
  Receipt,
  Users,
} from "lucide-react";
import {
  PARENT_CHILDREN_DATA,
  SCHOOL_ANNOUNCEMENTS,
  type AnnouncementItem,
} from "@/data/dashboard-data";
import { useAuth } from "@/context/auth-context";
import { cn, formatCurrencyINR } from "@/lib/utils";
import { StatCard } from "@/components/ui/stat-card";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ProgressBar } from "@/components/ui/progress-bar";
import { AnnouncementModal } from "@/components/shared/announcement-modal";

export function ParentDashboard() {
  const { currentUser, users, activeChildId, setActiveChildId } = useAuth();
  const [hwTab, setHwTab] = useState<"pending" | "completed">("pending");
  const [activeAnnouncement, setActiveAnnouncement] = useState<AnnouncementItem | null>(null);

  const linkedIds = currentUser?.linkedStudentIds ?? [];
  const linkedProfiles = users.filter(
    (u) => u.role === "student" && linkedIds.includes(u.id)
  );
  const selectedStudentId =
    activeChildId && linkedIds.includes(activeChildId)
      ? activeChildId
      : linkedIds[0] ?? null;

  const childData = selectedStudentId ? PARENT_CHILDREN_DATA[selectedStudentId] : null;
  const selectedProfile = linkedProfiles.find((p) => p.id === selectedStudentId);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium text-slate-500">
          Parent & Family Portal · Scoped Strictly to Your Linked Children
        </p>
        <h1 className="mt-0.5 text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">
          Welcome, {currentUser?.fullName ?? "Parent"}
        </h1>
      </div>

      {/* My Children selector cards */}
      {linkedProfiles.length === 0 ? (
        <Card>
          <CardBody className="flex flex-col items-center py-10 text-center">
            <Users className="h-8 w-8 text-slate-400" />
            <h2 className="mt-3 text-sm font-semibold text-slate-900">
              No linked children found on this account
            </h2>
            <p className="mt-1 max-w-md text-xs text-slate-500">
              Contact the Principal&apos;s office to link your guardian profile to your child&apos;s student account.
            </p>
          </CardBody>
        </Card>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {linkedProfiles.map((child) => {
            const isSelected = child.id === selectedStudentId;
            return (
              <button
                key={child.id}
                type="button"
                onClick={() => setActiveChildId(child.id)}
                className={cn(
                  "flex items-center justify-between gap-3 rounded-xl border p-4 text-left transition-all cursor-pointer",
                  isSelected
                    ? "border-[#0f2942] bg-[#0f2942] text-white shadow-sm"
                    : "border-slate-200 bg-white text-slate-900 hover:border-[#0f2942]/40"
                )}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={cn(
                      "flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-xs font-semibold",
                      isSelected ? "bg-white/15 text-white" : "bg-slate-100 text-[#0f2942]"
                    )}
                  >
                    {child.avatarInitials}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{child.fullName}</p>
                    <p
                      className={cn(
                        "truncate text-xs",
                        isSelected ? "text-slate-300" : "text-slate-500"
                      )}
                    >
                      {child.gradeSection ?? "Grade pending"} · {child.designation ?? child.employeeOrStudentId}
                    </p>
                  </div>
                </div>
                {isSelected ? <CheckCircle2 className="h-4.5 w-4.5 shrink-0 text-teal-300" /> : null}
              </button>
            );
          })}
        </div>
      )}

      {selectedProfile && !childData ? (
        <Card>
          <CardBody className="py-8 text-sm text-slate-600">
            Selected child: <strong className="text-slate-900">{selectedProfile.fullName}</strong> (
            {selectedProfile.employeeOrStudentId}). Detailed academic preview records are not yet populated for this newly linked student.
          </CardBody>
        </Card>
      ) : null}

      {selectedProfile && childData ? (
        <>
          {/* Overview KPIs — clickable */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label="Today's Attendance"
              value={childData.todayAttendance}
              meta={`${childData.attendancePct}% overall attendance`}
              icon={<CalendarCheck className="h-4 w-4" />}
              tone="success"
              href="/parent/attendance"
            />
            <StatCard
              label="Academic Progress"
              value={`${childData.termAverage}%`}
              meta={`Class Teacher: ${childData.classTeacher}`}
              icon={<Award className="h-4 w-4" />}
              href="/parent/academic-progress"
            />
            <StatCard
              label="Pending Homework"
              value={childData.pendingHomework.length}
              meta={`${childData.upcomingExamsCount} upcoming examinations`}
              icon={<ClipboardList className="h-4 w-4" />}
              tone="warning"
              href="/parent/homework"
            />
            <StatCard
              label="Fee Payment Status"
              value={childData.feeStatus}
              meta={
                childData.feeBalance > 0
                  ? `${formatCurrencyINR(childData.feeBalance)} · ${childData.feeDueDate}`
                  : childData.feeDueDate
              }
              icon={<Receipt className="h-4 w-4" />}
              tone={
                childData.feeStatus === "Paid"
                  ? "success"
                  : childData.feeStatus === "Overdue"
                  ? "danger"
                  : "warning"
              }
              href="/parent/fees"
            />
          </div>

          {/* Attendance + Academic Progress */}
          <div className="grid gap-6 lg:grid-cols-12">
            <Card className="lg:col-span-5">
              <CardHeader
                title="Attendance Summary & History"
                subtitle={`${childData.fullName} — Monthly breakdown & absences`}
                action={
                  <Link
                    href="/parent/attendance"
                    className="text-xs font-medium text-[#0f2942] hover:underline"
                  >
                    Leave Request →
                  </Link>
                }
              />
              <CardBody className="space-y-4">
                <div className="grid grid-cols-3 gap-2 text-center">
                  {childData.monthlyAttendance.map((m) => (
                    <div
                      key={m.month}
                      className="rounded-lg border border-slate-200 bg-slate-50 p-2.5"
                    >
                      <p className="text-[11px] text-slate-500">{m.month}</p>
                      <p className="mt-1 text-base font-semibold text-slate-900 tabular-nums">
                        {m.pct}%
                      </p>
                      <p className="text-[10px] text-slate-400">
                        {m.absences} absence{m.absences === 1 ? "" : "s"}
                      </p>
                    </div>
                  ))}
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-800">Absence History</p>
                  <div className="mt-2 divide-y divide-slate-100 rounded-lg border border-slate-200">
                    {childData.absenceHistory.map((ab) => (
                      <div
                        key={ab.date}
                        className="flex items-center justify-between px-3 py-2 text-xs"
                      >
                        <div>
                          <p className="font-medium text-slate-800">{ab.date}</p>
                          <p className="text-[11px] text-slate-500">{ab.reason}</p>
                        </div>
                        <Badge variant="success">Approved</Badge>
                      </div>
                    ))}
                  </div>
                </div>
              </CardBody>
            </Card>

            <Card className="lg:col-span-7">
              <CardHeader
                title="Academic Progress"
                subtitle="Subject performance, exam results, and teacher updates"
                action={
                  <Link
                    href="/parent/examinations"
                    className="text-xs font-medium text-[#0f2942] hover:underline"
                  >
                    Exams & Results →
                  </Link>
                }
              />
              <CardBody className="grid gap-6 md:grid-cols-2">
                <div className="space-y-3">
                  <p className="text-xs font-semibold text-slate-800">Subject-wise Performance</p>
                  {childData.subjectProgress.map((s) => (
                    <div key={s.subject} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-700">{s.subject}</span>
                        <span className="font-semibold text-slate-900 tabular-nums">
                          {s.score}%
                        </span>
                      </div>
                      <ProgressBar value={s.score} barClassName="bg-[#0d9488]" />
                    </div>
                  ))}
                </div>
                <div className="space-y-4">
                  <div>
                    <p className="text-xs font-semibold text-slate-800">Recent Results</p>
                    <div className="mt-2 divide-y divide-slate-100 rounded-lg border border-slate-200">
                      {childData.recentResults.map((res) => (
                        <div
                          key={res.subject}
                          className="flex items-center justify-between px-3 py-2 text-xs"
                        >
                          <span className="font-medium text-slate-800">{res.subject}</span>
                          <span className="tabular-nums text-slate-600">
                            {res.score} · <strong className="text-emerald-700">{res.grade}</strong>
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-slate-800">Teacher Updates</p>
                    {childData.teacherUpdates.map((tu) => (
                      <div
                        key={tu.note}
                        className="mt-2 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs"
                      >
                        <p className="text-slate-700">{tu.note}</p>
                        <p className="mt-1 text-[11px] text-slate-400">
                          {tu.teacher} · {tu.date}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </CardBody>
            </Card>
          </div>

          {/* Homework (tabbed) + Fees (with history) */}
          <div className="grid gap-6 lg:grid-cols-12">
            <Card className="lg:col-span-6">
              <CardHeader
                title="Homework"
                subtitle={`${childData.fullName}'s assignments and deadlines`}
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
                      Pending ({childData.pendingHomework.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setHwTab("completed")}
                      className={cn(
                        "rounded px-2 py-1 font-medium cursor-pointer",
                        hwTab === "completed" ? "bg-white text-slate-900 shadow-xs" : "text-slate-500"
                      )}
                    >
                      Completed ({childData.completedHomework.length})
                    </button>
                  </div>
                }
              />
              <div className="divide-y divide-slate-100">
                {hwTab === "pending"
                  ? childData.pendingHomework.map((hw) => (
                      <div
                        key={hw.title}
                        className="flex items-start justify-between gap-3 px-5 py-3.5"
                      >
                        <div>
                          <Badge variant="neutral">{hw.subject}</Badge>
                          <p className="mt-1 text-xs font-semibold text-slate-900">{hw.title}</p>
                        </div>
                        <span className="shrink-0 text-[11px] font-medium text-amber-700">
                          Due {hw.due}
                        </span>
                      </div>
                    ))
                  : childData.completedHomework.map((hw) => (
                      <div
                        key={hw.title}
                        className="flex items-start justify-between gap-3 px-5 py-3.5"
                      >
                        <div>
                          <Badge variant="success">{hw.subject}</Badge>
                          <p className="mt-1 text-xs font-semibold text-slate-900">{hw.title}</p>
                        </div>
                        <span className="shrink-0 text-[11px] text-slate-500">
                          {hw.submittedOn}
                        </span>
                      </div>
                    ))}
              </div>
            </Card>

            <Card className="lg:col-span-6">
              <CardHeader
                title="Fees & Payment History"
                subtitle={childData.feeDueDate}
                action={
                  <Link
                    href="/parent/fees"
                    className="text-xs font-medium text-[#0f2942] hover:underline"
                  >
                    Fee Ledger →
                  </Link>
                }
              />
              <div className="divide-y divide-slate-100">
                {childData.paymentHistory.map((ph) => (
                  <div
                    key={ph.receipt}
                    className="flex items-center justify-between gap-3 px-5 py-3.5 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-slate-900">{ph.term}</p>
                      <p className="text-[11px] text-slate-500">
                        <span className="font-mono">{ph.receipt}</span> · {ph.date}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-slate-900 tabular-nums">
                        {formatCurrencyINR(ph.amount)}
                      </p>
                      <Badge variant="success">{ph.status}</Badge>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </div>

          {/* Communication & Clickable Announcements */}
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader
                title="School Announcements"
                subtitle="Click any notice to read details"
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
                        <Megaphone className="h-3.5 w-3.5 text-[#0f2942]" />
                        <p className="truncate text-xs font-semibold text-slate-900">
                          {ann.title}
                        </p>
                      </div>
                      <p className="mt-0.5 text-[11px] text-slate-500">{ann.summary}</p>
                    </div>
                    <ArrowRight className="mt-1 h-3.5 w-3.5 shrink-0 text-slate-300" />
                  </button>
                ))}
              </div>
            </Card>

            <Card>
              <CardHeader
                title="Teacher Communication & Meetings"
                subtitle="Authorized staff updates"
                action={
                  <Link
                    href="/parent/communication"
                    className="text-xs font-medium text-[#0f2942] hover:underline"
                  >
                    Request PTM →
                  </Link>
                }
              />
              <div className="divide-y divide-slate-100">
                {childData.recentMessages.map((msg) => (
                  <div key={msg.text} className="px-5 py-3.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-slate-900">{msg.from}</span>
                      <span className="text-[11px] text-slate-400">{msg.date}</span>
                    </div>
                    <p className="mt-1 text-xs text-slate-600">{msg.text}</p>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </>
      ) : null}

      <AnnouncementModal
        announcement={activeAnnouncement}
        onClose={() => setActiveAnnouncement(null)}
      />
    </div>
  );
}
