"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  BadgeCheck,
  CalendarClock,
  ClipboardCheck,
  FileText,
  FolderKanban,
  UserPlus,
} from "lucide-react";
import { OFFICE_DATA } from "@/data/dashboard-data";
import { useAuth } from "@/context/auth-context";
import { cn } from "@/lib/utils";
import { StatCard } from "@/components/ui/stat-card";
import { Card, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

type EnquiryStatusFilter = "All" | "New" | "Follow-up" | "Docs Pending" | "Scheduled";

export function OfficeDashboard() {
  const { currentUser } = useAuth();
  const { metrics } = OFFICE_DATA;
  const [enquiryFilter, setEnquiryFilter] = useState<EnquiryStatusFilter>("All");

  const filteredEnquiries = useMemo(() => {
    if (enquiryFilter === "All") return OFFICE_DATA.enquiries;
    return OFFICE_DATA.enquiries.filter((e) => e.status === enquiryFilter);
  }, [enquiryFilter]);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium text-slate-500">
          Front Office & Administrative Operations
        </p>
        <h1 className="mt-0.5 text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">
          Welcome, {currentUser?.fullName ?? "Administrative Officer"}
        </h1>
      </div>

      {/* Overview KPIs — clickable */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          label="Total Admission Enquiries"
          value={metrics.totalEnquiries}
          meta="Academic Year 2027–28"
          icon={<UserPlus className="h-4 w-4" />}
          href="/office/admissions"
        />
        <StatCard
          label="New Applications"
          value={metrics.newApplications}
          meta="Submitted this week"
          icon={<FileText className="h-4 w-4" />}
          tone="success"
          href="/office/admissions"
        />
        <StatCard
          label="Pending Applications"
          value={metrics.pendingApplications}
          meta="Awaiting review or approval"
          icon={<ClipboardCheck className="h-4 w-4" />}
          tone="warning"
          href="/office/admissions"
        />
        <StatCard
          label="Registered Students"
          value={metrics.registeredStudents}
          meta="Completed this cycle"
          icon={<FolderKanban className="h-4 w-4" />}
          href="/office/student-records"
        />
        <StatCard
          label="Upcoming Appointments"
          value={metrics.appointmentsToday}
          meta="Front desk schedule today"
          icon={<CalendarClock className="h-4 w-4" />}
          href="/office/front-desk"
        />
        <StatCard
          label="Pending Document Verification"
          value={metrics.pendingDocVerification}
          meta="Transfer & birth certificates"
          icon={<BadgeCheck className="h-4 w-4" />}
          tone="warning"
          href="/office/documents"
        />
      </div>

      {/* Admission Enquiries (filterable) + Admission Applications */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader
            title="Admission Enquiries"
            subtitle="Filter enquiries by follow-up status"
            action={
              <div className="flex flex-wrap gap-1">
                {(["All", "New", "Follow-up", "Docs Pending", "Scheduled"] as EnquiryStatusFilter[]).map(
                  (tab) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setEnquiryFilter(tab)}
                      className={cn(
                        "rounded-md px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer",
                        enquiryFilter === tab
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
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3">ID</th>
                  <th className="px-5 py-3">Applicant</th>
                  <th className="px-5 py-3">Grade</th>
                  <th className="px-5 py-3">Follow-up</th>
                  <th className="px-5 py-3 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredEnquiries.map((enq) => (
                  <tr key={enq.id} className="hover:bg-slate-50/60">
                    <td className="px-5 py-3.5 font-mono text-xs text-slate-500">{enq.id}</td>
                    <td className="px-5 py-3.5">
                      <p className="text-xs font-semibold text-slate-900">{enq.studentName}</p>
                      <p className="text-[11px] text-slate-500">
                        {enq.guardian} · {enq.source}
                      </p>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-700">{enq.grade}</td>
                    <td className="px-5 py-3.5 text-xs text-slate-600">{enq.followUp}</td>
                    <td className="px-5 py-3.5 text-right">
                      <Badge
                        variant={
                          enq.status === "New"
                            ? "info"
                            : enq.status === "Docs Pending"
                            ? "warning"
                            : "neutral"
                        }
                      >
                        {enq.status}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader
            title="Admission Applications"
            subtitle="Verification and approval tracking"
            action={
              <Link
                href="/office/admissions"
                className="text-xs font-medium text-[#0f2942] hover:underline"
              >
                Open →
              </Link>
            }
          />
          <div className="divide-y divide-slate-100">
            {OFFICE_DATA.applications.map((app) => (
              <div key={app.id} className="px-5 py-3.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-slate-900">
                    {app.applicant} · {app.grade}
                  </p>
                  <span className="font-mono text-[11px] text-slate-400">{app.id}</span>
                </div>
                <div className="mt-1.5 flex items-center justify-between gap-2">
                  <Badge
                    variant={
                      app.stage === "Pending Document Verification"
                        ? "warning"
                        : app.stage === "Awaiting Principal Approval"
                        ? "info"
                        : "neutral"
                    }
                  >
                    {app.stage}
                  </Badge>
                  <span className="text-[11px] text-slate-400">{app.submitted}</span>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Student Records + Front Desk (Appointments & Visitors) */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader
            title="Student Records"
            subtitle="Recent registrations & incomplete profiles"
            action={
              <Link
                href="/office/student-records"
                className="text-xs font-medium text-[#0f2942] hover:underline"
              >
                Records →
              </Link>
            }
          />
          <div className="divide-y divide-slate-100">
            {OFFICE_DATA.recentRegistrations.map((rec) => (
              <div key={rec.id} className="flex items-start justify-between gap-3 px-5 py-3.5">
                <div>
                  <p className="text-xs font-semibold text-slate-900">
                    {rec.name} ({rec.grade})
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    <span className="font-mono">{rec.id}</span> · {rec.note}
                  </p>
                </div>
                <Badge variant={rec.status === "Complete" ? "success" : "warning"}>
                  {rec.status}
                </Badge>
              </div>
            ))}
          </div>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader
            title="Front Desk"
            subtitle="Appointments and currently checked-in campus visitors"
            action={
              <Link
                href="/office/visitors"
                className="text-xs font-medium text-[#0f2942] hover:underline"
              >
                Visitor Log →
              </Link>
            }
          />
          <div className="grid divide-y divide-slate-100 md:grid-cols-2 md:divide-x md:divide-y-0">
            <div className="p-5 space-y-3">
              <p className="text-xs font-semibold text-slate-800">Appointments Today</p>
              {OFFICE_DATA.appointments.map((apt) => (
                <div key={apt.time} className="rounded-lg border border-slate-100 bg-slate-50 p-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-900">{apt.visitor}</span>
                    <span className="font-medium text-[#0f2942] tabular-nums">{apt.time}</span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-600">{apt.purpose}</p>
                </div>
              ))}
            </div>
            <div className="p-5 space-y-3">
              <p className="text-xs font-semibold text-slate-800">Active Visitors</p>
              {OFFICE_DATA.visitors.map((v) => (
                <div
                  key={v.badge}
                  className="flex items-center justify-between gap-2 rounded-lg border border-slate-100 bg-slate-50 p-3"
                >
                  <div>
                    <p className="text-xs font-semibold text-slate-900">{v.name}</p>
                    <p className="text-[11px] text-slate-500">{v.purpose}</p>
                  </div>
                  <div className="text-right">
                    <Badge variant="neutral">{v.badge}</Badge>
                    <p className="mt-1 text-[10px] text-slate-400">{v.checkIn}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Card>
      </div>

      {/* Administrative Tasks + Recent Activities */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="Pending Administrative Tasks"
            subtitle="Documentation and reminder queue"
          />
          <div className="divide-y divide-slate-100">
            {OFFICE_DATA.pendingTasks.map((t) => (
              <div key={t.task} className="flex items-start justify-between gap-3 px-5 py-3.5">
                <div>
                  <p className="text-xs font-medium text-slate-800">{t.task}</p>
                  <p className="mt-0.5 text-[11px] text-slate-400">{t.category}</p>
                </div>
                <Badge variant={t.due === "Today" ? "warning" : "neutral"}>{t.due}</Badge>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <CardHeader title="Recent Activities" subtitle="Latest front office actions" />
          <div className="divide-y divide-slate-100">
            {OFFICE_DATA.recentActivities.map((act) => (
              <div key={act.text} className="px-5 py-3.5">
                <p className="text-xs text-slate-700">{act.text}</p>
                <p className="mt-0.5 text-[11px] text-slate-400">{act.time}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
