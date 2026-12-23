"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Briefcase,
  CalendarCheck,
  CheckSquare,
  GraduationCap,
  IndianRupee,
  School,
  ShieldCheck,
  UserPlus,
  Users,
} from "lucide-react";
import { PRINCIPAL_DATA } from "@/data/dashboard-data";
import { useAuth } from "@/context/auth-context";
import { cn, formatCurrencyINR } from "@/lib/utils";
import { StatCard } from "@/components/ui/stat-card";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MiniBarChart, ProgressBar } from "@/components/ui/progress-bar";

type ActivityFilter = "All" | "Academic" | "Finance" | "Admissions" | "Admin";

export function PrincipalDashboard() {
  const { currentUser, users } = useAuth();
  const { metrics } = PRINCIPAL_DATA;
  const [attendanceView, setAttendanceView] = useState<"trend" | "class">("trend");
  const [activityFilter, setActivityFilter] = useState<ActivityFilter>("All");

  const activeUsers = users.filter((u) => u.status === "active").length;
  const filteredActivities = useMemo(() => {
    if (activityFilter === "All") return PRINCIPAL_DATA.recentActivities;
    return PRINCIPAL_DATA.recentActivities.filter((a) => a.category === activityFilter);
  }, [activityFilter]);

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-medium text-slate-500">
            Executive Overview · Academic Year 2026–27
          </p>
          <h1 className="mt-0.5 text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">
            Welcome back, {currentUser?.fullName ?? "Principal"}
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/principal/users">
            <Button size="sm">
              <ShieldCheck className="h-4 w-4" />
              Users ({users.length})
            </Button>
          </Link>
          <Link href="/principal/approvals">
            <Button variant="outline" size="sm">
              <CheckSquare className="h-4 w-4" />
              Approvals ({PRINCIPAL_DATA.pendingTasks.length})
            </Button>
          </Link>
        </div>
      </div>

      {/* Overview KPIs — all clickable */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Students"
          value={metrics.totalStudents}
          meta={`+${metrics.newlyAdmitted} newly admitted`}
          icon={<GraduationCap className="h-4 w-4" />}
          tone="success"
          href="/principal/students"
        />
        <StatCard
          label="Total Teachers"
          value={metrics.totalTeachers}
          meta={`${PRINCIPAL_DATA.staffOverview.teachingPresent} present today`}
          icon={<Users className="h-4 w-4" />}
          href="/principal/hr-staff"
        />
        <StatCard
          label="Administrative Staff"
          value={metrics.totalAdminStaff}
          meta={`${PRINCIPAL_DATA.staffOverview.nonTeachingPresent} present today`}
          icon={<Briefcase className="h-4 w-4" />}
          href="/principal/hr-staff"
        />
        <StatCard
          label="Total Classes"
          value={metrics.totalClasses}
          meta="Across 3 school wings"
          icon={<School className="h-4 w-4" />}
          href="/principal/academics"
        />
        <StatCard
          label="Today's Attendance"
          value={`${metrics.attendanceTodayPct}%`}
          meta={`${metrics.presentCount} present · ${metrics.absentCount} absent`}
          icon={<CalendarCheck className="h-4 w-4" />}
          tone="success"
          href="/principal/attendance"
        />
        <StatCard
          label="New Admission Enquiries"
          value={metrics.newEnquiries}
          meta={`${PRINCIPAL_DATA.admissions.underReview} applications under review`}
          icon={<UserPlus className="h-4 w-4" />}
          href="/principal/admissions"
        />
        <StatCard
          label="Pending Fee Collections"
          value={formatCurrencyINR(metrics.pendingFeeCollections)}
          meta={`${formatCurrencyINR(metrics.overdueFees)} overdue`}
          icon={<IndianRupee className="h-4 w-4" />}
          tone="warning"
          href="/principal/finance"
        />
        <StatCard
          label="Upcoming Examinations"
          value={metrics.upcomingExamsCount}
          meta="Unit Test 3 starts 12 Jan"
          icon={<BookOpen className="h-4 w-4" />}
          href="/principal/academics"
        />
      </div>

      {/* A. Student Overview + B. Attendance Overview */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader
            title="Student Overview"
            subtitle="Enrollment distribution and student status across wings"
            action={
              <Link
                href="/principal/students"
                className="text-xs font-medium text-[#0f2942] hover:underline"
              >
                Open Students →
              </Link>
            }
          />
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3">School Wing</th>
                  <th className="px-5 py-3">Classes</th>
                  <th className="px-5 py-3">Students</th>
                  <th className="px-5 py-3">Avg Score</th>
                  <th className="px-5 py-3 text-right">Attendance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {PRINCIPAL_DATA.classDistribution.map((row) => (
                  <tr key={row.wing} className="hover:bg-slate-50/60">
                    <td className="px-5 py-3 font-medium text-slate-900">{row.wing}</td>
                    <td className="px-5 py-3 text-slate-600 tabular-nums">{row.sections}</td>
                    <td className="px-5 py-3 text-slate-600 tabular-nums">{row.students}</td>
                    <td className="px-5 py-3 text-slate-600 tabular-nums">{row.avgScore}%</td>
                    <td className="px-5 py-3 text-right">
                      <Badge variant="success">{row.attendancePct}%</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="grid gap-3 border-t border-slate-100 px-5 py-3.5 sm:grid-cols-3">
            {PRINCIPAL_DATA.studentStatus.map((st) => (
              <div key={st.label} className="flex items-center justify-between text-xs">
                <span className="text-slate-600">{st.label}</span>
                <Badge variant={st.tone}>{st.count}</Badge>
              </div>
            ))}
          </div>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader
            title="Attendance Overview"
            subtitle="Switch between weekly trend and class-wise comparison"
            action={
              <div className="inline-flex rounded-md border border-slate-200 bg-slate-50 p-0.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setAttendanceView("trend")}
                  className={cn(
                    "rounded px-2 py-1 font-medium transition-colors cursor-pointer",
                    attendanceView === "trend"
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-500 hover:text-slate-800"
                  )}
                >
                  Weekly
                </button>
                <button
                  type="button"
                  onClick={() => setAttendanceView("class")}
                  className={cn(
                    "rounded px-2 py-1 font-medium transition-colors cursor-pointer",
                    attendanceView === "class"
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-500 hover:text-slate-800"
                  )}
                >
                  By Class
                </button>
              </div>
            }
          />
          <CardBody>
            <MiniBarChart
              data={
                attendanceView === "trend"
                  ? PRINCIPAL_DATA.attendanceTrend
                  : PRINCIPAL_DATA.classAttendanceComparison
              }
              barColorClass="bg-[#0d9488]"
              maxOverride={100}
            />
            <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-600">
              <span>
                Present: <strong className="text-emerald-700">{metrics.presentCount}</strong>
              </span>
              <span>
                Absent: <strong className="text-rose-700">{metrics.absentCount}</strong>
              </span>
              <Link
                href="/principal/attendance"
                className="font-medium text-[#0f2942] hover:underline"
              >
                Details →
              </Link>
            </div>
          </CardBody>
        </Card>
      </div>

      {/* C. Academic Overview + D. Admission Overview */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader
            title="Academic Overview"
            subtitle="Subject averages, upcoming exams, and classes needing attention"
            action={
              <Link
                href="/principal/academics"
                className="text-xs font-medium text-[#0f2942] hover:underline"
              >
                Open Academics →
              </Link>
            }
          />
          <CardBody className="grid gap-6 md:grid-cols-2">
            <div className="space-y-3">
              <p className="text-xs font-semibold text-slate-800">Examination Performance</p>
              {PRINCIPAL_DATA.academicPerformance.map((item) => (
                <div key={item.subject} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-600">{item.subject}</span>
                    <span className="font-semibold text-slate-900 tabular-nums">
                      {item.average}%
                    </span>
                  </div>
                  <ProgressBar value={item.average} />
                </div>
              ))}
            </div>
            <div className="space-y-4">
              <div>
                <p className="text-xs font-semibold text-slate-800">Classes Requiring Attention</p>
                <div className="mt-2 space-y-2">
                  {PRINCIPAL_DATA.classesNeedingAttention.map((c) => (
                    <div
                      key={c.className}
                      className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-slate-900">{c.className}</span>
                        <Badge variant={c.severity === "High" ? "danger" : "warning"}>
                          {c.severity}
                        </Badge>
                      </div>
                      <p className="mt-1 text-[11px] text-slate-600">{c.issue}</p>
                    </div>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-800">Upcoming Examinations</p>
                <ul className="mt-2 space-y-1.5 text-xs">
                  {PRINCIPAL_DATA.upcomingExams.map((ex) => (
                    <li
                      key={ex.title}
                      className="flex items-center justify-between gap-2 text-slate-600"
                    >
                      <span className="truncate font-medium text-slate-800">{ex.title}</span>
                      <span className="shrink-0 text-[11px] text-slate-500">{ex.date}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </CardBody>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader
            title="Admission Overview"
            subtitle="Pipeline for Academic Year 2027–28"
            action={
              <Link
                href="/principal/admissions"
                className="text-xs font-medium text-[#0f2942] hover:underline"
              >
                Manage →
              </Link>
            }
          />
          <CardBody className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <p className="text-[11px] text-slate-500">New Enquiries</p>
                <p className="mt-1 text-xl font-semibold text-slate-900 tabular-nums">
                  {PRINCIPAL_DATA.admissions.newEnquiries}
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <p className="text-[11px] text-slate-500">Under Review</p>
                <p className="mt-1 text-xl font-semibold text-slate-900 tabular-nums">
                  {PRINCIPAL_DATA.admissions.underReview}
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <p className="text-[11px] text-slate-500">Approved</p>
                <p className="mt-1 text-xl font-semibold text-emerald-700 tabular-nums">
                  {PRINCIPAL_DATA.admissions.approved}
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <p className="text-[11px] text-slate-500">Pending Apps</p>
                <p className="mt-1 text-xl font-semibold text-amber-700 tabular-nums">
                  {PRINCIPAL_DATA.admissions.pendingApplications}
                </p>
              </div>
            </div>
            <div className="rounded-lg border border-slate-100 bg-slate-50/70 px-3.5 py-2.5 text-xs text-slate-600">
              Active directory accounts in preview: <strong className="text-slate-900">{activeUsers}</strong> of {users.length} provisioned.
            </div>
          </CardBody>
        </Card>
      </div>

      {/* E. Financial Overview + F. Staff Overview */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader
            title="Financial Overview"
            subtitle="Fee collection progress, monthly trend, and recent payments"
            action={
              <Link
                href="/principal/finance"
                className="text-xs font-medium text-[#0f2942] hover:underline"
              >
                Open Finance →
              </Link>
            }
          />
          <CardBody className="grid gap-6 md:grid-cols-2">
            <div>
              <div className="flex items-baseline justify-between text-xs">
                <span className="text-slate-500">Collected vs Target</span>
                <span className="font-semibold text-slate-900 tabular-nums">
                  {formatCurrencyINR(metrics.feeCollected)}
                </span>
              </div>
              <ProgressBar
                value={metrics.feeCollected}
                max={metrics.feeTarget}
                className="mt-2"
                barClassName="bg-emerald-600"
              />
              <MiniBarChart
                data={PRINCIPAL_DATA.monthlyCollection}
                barColorClass="bg-[#0f2942]"
                maxOverride={100}
              />
            </div>
            <div className="flex flex-col justify-between gap-4">
              <div>
                <p className="text-xs font-semibold text-slate-800">Recent Payments</p>
                <div className="mt-2 divide-y divide-slate-100 rounded-lg border border-slate-200">
                  {PRINCIPAL_DATA.recentPayments.map((p) => (
                    <div
                      key={p.receipt}
                      className="flex items-center justify-between px-3 py-2.5 text-xs"
                    >
                      <div>
                        <p className="font-mono font-medium text-slate-900">{p.receipt}</p>
                        <p className="text-[11px] text-slate-500">
                          {p.grade} · {p.mode}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-slate-900 tabular-nums">
                          {formatCurrencyINR(p.amount)}
                        </p>
                        <Badge variant={p.status === "Verified" ? "success" : "warning"}>
                          {p.status}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="flex justify-between rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                <span>Outstanding Balance</span>
                <span className="font-semibold tabular-nums">
                  {formatCurrencyINR(metrics.pendingFeeCollections)}
                </span>
              </div>
            </div>
          </CardBody>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader
            title="Staff Overview"
            subtitle="Teaching, non-teaching attendance, and leave queue"
            action={
              <Link
                href="/principal/hr-staff"
                className="text-xs font-medium text-[#0f2942] hover:underline"
              >
                HR & Staff →
              </Link>
            }
          />
          <CardBody className="space-y-4">
            <div className="space-y-3">
              <div>
                <div className="flex justify-between text-xs">
                  <span className="font-medium text-slate-700">Teaching Staff</span>
                  <span className="font-semibold text-slate-900 tabular-nums">
                    {PRINCIPAL_DATA.staffOverview.teachingPresent} /{" "}
                    {PRINCIPAL_DATA.staffOverview.teachingTotal} present
                  </span>
                </div>
                <ProgressBar
                  value={PRINCIPAL_DATA.staffOverview.teachingPresent}
                  max={PRINCIPAL_DATA.staffOverview.teachingTotal}
                  className="mt-1.5"
                  barClassName="bg-[#0d9488]"
                />
              </div>
              <div>
                <div className="flex justify-between text-xs">
                  <span className="font-medium text-slate-700">Non-Teaching / Admin Staff</span>
                  <span className="font-semibold text-slate-900 tabular-nums">
                    {PRINCIPAL_DATA.staffOverview.nonTeachingPresent} /{" "}
                    {PRINCIPAL_DATA.staffOverview.nonTeachingTotal} present
                  </span>
                </div>
                <ProgressBar
                  value={PRINCIPAL_DATA.staffOverview.nonTeachingPresent}
                  max={PRINCIPAL_DATA.staffOverview.nonTeachingTotal}
                  className="mt-1.5"
                  barClassName="bg-[#0f2942]"
                />
              </div>
            </div>
            <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-xs">
              <div>
                <p className="font-semibold text-slate-900">Pending Leave Requests</p>
                <p className="text-[11px] text-slate-500">Awaiting Principal review</p>
              </div>
              <Badge variant="warning">
                {PRINCIPAL_DATA.staffOverview.pendingLeaveRequests} pending
              </Badge>
            </div>
          </CardBody>
        </Card>
      </div>

      {/* G. Recent Activities + H. Pending Tasks */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader
            title="Recent Activities"
            subtitle="Filter administrative updates by category"
            action={
              <div className="flex flex-wrap gap-1">
                {(["All", "Academic", "Finance", "Admissions", "Admin"] as ActivityFilter[]).map(
                  (tab) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setActivityFilter(tab)}
                      className={cn(
                        "rounded-md px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer",
                        activityFilter === tab
                          ? "bg-[#0f2942] text-white"
                          : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                      )}
                    >
                      {tab}
                    </button>
                  )
                )}
              </div>
            }
          />
          <div className="divide-y divide-slate-100">
            {filteredActivities.map((act) => (
              <div
                key={act.id}
                className="flex items-start justify-between gap-3 px-5 py-3.5 text-xs"
              >
                <div className="space-y-0.5">
                  <p className="font-medium text-slate-800">{act.text}</p>
                  <p className="text-[11px] text-slate-400">{act.time}</p>
                </div>
                <Badge variant="neutral">{act.category}</Badge>
              </div>
            ))}
          </div>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader
            title="Pending Tasks"
            subtitle="Operations requiring administrative attention"
          />
          <div className="divide-y divide-slate-100">
            {PRINCIPAL_DATA.pendingTasks.map((task) => (
              <Link
                key={task.id}
                href={task.href}
                className="group flex items-center justify-between gap-3 px-5 py-3.5 transition-colors hover:bg-slate-50"
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-slate-900 group-hover:text-[#0f2942]">
                    {task.title}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    {task.module} · {task.id}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <Badge variant={task.priority === "High" ? "danger" : "neutral"}>
                    {task.priority}
                  </Badge>
                  <ArrowRight className="h-3.5 w-3.5 text-slate-300 group-hover:text-[#0f2942]" />
                </div>
              </Link>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
