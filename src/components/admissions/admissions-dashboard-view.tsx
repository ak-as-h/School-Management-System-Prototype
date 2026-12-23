"use client";

import React, { useMemo, useState } from "react";
import { ADM_TODAY, useAdmissions } from "@/context/admissions-context";
import { useAcademic } from "@/context/academic-context";
import { useAuth } from "@/context/auth-context";
import { ADMISSION_STAGES, ENQUIRY_SOURCES, getStageLabel, type AdmissionStage, type EnquirySource } from "@/types/admissions";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { StatCard } from "@/components/ui/stat-card";

export function AdmissionsDashboardView() {
  const { users } = useAuth();
  const { academicYears, activeYear } = useAcademic();
  const { enquiries, followUps, applications } = useAdmissions();

  const [yearFilter, setYearFilter] = useState(activeYear.id);
  const [statusFilter, setStatusFilter] = useState<"all" | AdmissionStage>("all");
  const [gradeFilter, setGradeFilter] = useState("all");
  const [sourceFilter, setSourceFilter] = useState<"all" | EnquirySource>("all");
  const [staffFilter, setStaffFilter] = useState("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const staffOptions = useMemo(
    () => users.filter((u) => u.role === "office" || u.role === "principal"),
    [users]
  );

  const filteredEnquiries = useMemo(() => {
    return enquiries.filter((e) => {
      if (yearFilter !== "all" && e.applyingAcademicYearId !== yearFilter) return false;
      if (statusFilter !== "all" && e.stage !== statusFilter) return false;
      if (gradeFilter !== "all" && e.applyingGrade !== gradeFilter) return false;
      if (sourceFilter !== "all" && e.source !== sourceFilter) return false;
      if (staffFilter !== "all" && e.assignedStaffId !== staffFilter) return false;
      if (startDate && e.enquiryDate < startDate) return false;
      if (endDate && e.enquiryDate > endDate) return false;
      return true;
    });
  }, [enquiries, yearFilter, statusFilter, gradeFilter, sourceFilter, staffFilter, startDate, endDate]);

  const filteredApps = useMemo(() => {
    const enqIds = new Set(filteredEnquiries.map((e) => e.id));
    return applications.filter((a) => enqIds.has(a.enquiryId));
  }, [applications, filteredEnquiries]);

  const kpis = useMemo(() => {
    const total = filteredEnquiries.length;
    const completed = filteredApps.filter((a) => a.status === "admission_completed").length;
    const approved = filteredApps.filter((a) => a.status === "approved" || a.status === "admission_completed").length;
    return {
      total,
      newEnq: filteredEnquiries.filter((e) => e.stage === "new_enquiry").length,
      awaitingFollowUp: filteredEnquiries.filter((e) =>
        e.stage === "contact_pending" || e.stage === "follow_up_required"
      ).length,
      appsSubmitted: filteredApps.length,
      underReview: filteredApps.filter((a) => a.status === "under_review").length,
      awaitingDocs: filteredApps.filter((a) => a.status === "documents_pending").length,
      approved: filteredApps.filter((a) => a.status === "approved").length,
      rejected: filteredApps.filter((a) => a.status === "rejected").length,
      completed,
      conversionRate: total > 0 ? Math.round((approved / total) * 1000) / 10 : 0,
    };
  }, [filteredEnquiries, filteredApps]);

  const upcomingFollowUps = followUps
    .filter((f) => f.status === "pending")
    .sort((a, b) => a.scheduledDate.localeCompare(b.scheduledDate))
    .slice(0, 5);

  const pendingAppReviews = filteredApps.filter(
    (a) => a.status === "application_submitted" || a.status === "under_review"
  );
  const incompleteApps = filteredApps.filter((a) =>
    a.documents.some((d) => d.status === "not_uploaded" || d.status === "rejected")
  );
  const recentActivities = filteredEnquiries
    .flatMap((e) => e.auditHistory.map((h) => ({ ...h, enquiryCode: e.enquiryCode })))
    .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
    .slice(0, 6);

  const uniqueGrades = Array.from(new Set(enquiries.map((e) => e.applyingGrade)));

  return (
    <div className="space-y-5">
      {/* Filters */}
      <Card>
        <CardBody className="flex flex-wrap items-center gap-2 py-3 text-xs">
          <select aria-label="Academic year" value={yearFilter} onChange={(e) => setYearFilter(e.target.value)} className="h-9 rounded-lg border border-slate-300 bg-white px-2.5">
            <option value="all">All Years</option>
            {academicYears.map((y) => <option key={y.id} value={y.id}>{y.label}</option>)}
          </select>
          <select aria-label="Admission status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as "all" | AdmissionStage)} className="h-9 rounded-lg border border-slate-300 bg-white px-2.5">
            <option value="all">All Stages</option>
            {ADMISSION_STAGES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
          </select>
          <select aria-label="Class applying for" value={gradeFilter} onChange={(e) => setGradeFilter(e.target.value)} className="h-9 rounded-lg border border-slate-300 bg-white px-2.5">
            <option value="all">All Classes</option>
            {uniqueGrades.map((g) => <option key={g} value={g}>{g}</option>)}
          </select>
          <select aria-label="Enquiry source" value={sourceFilter} onChange={(e) => setSourceFilter(e.target.value as "all" | EnquirySource)} className="h-9 rounded-lg border border-slate-300 bg-white px-2.5">
            <option value="all">All Sources</option>
            {ENQUIRY_SOURCES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
          </select>
          <select aria-label="Assigned staff" value={staffFilter} onChange={(e) => setStaffFilter(e.target.value)} className="h-9 rounded-lg border border-slate-300 bg-white px-2.5">
            <option value="all">All Staff</option>
            {staffOptions.map((u) => <option key={u.id} value={u.id}>{u.fullName}</option>)}
          </select>
          <input type="date" aria-label="From date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="h-9 rounded-lg border border-slate-300 bg-white px-2.5" />
          <input type="date" aria-label="To date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="h-9 rounded-lg border border-slate-300 bg-white px-2.5" />
        </CardBody>
      </Card>

      {/* Dynamic KPIs (all computed from live records) */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard label="Total Enquiries" value={kpis.total} />
        <StatCard label="New Enquiries" value={kpis.newEnq} tone="warning" />
        <StatCard label="Awaiting Follow-up" value={kpis.awaitingFollowUp} tone="warning" />
        <StatCard label="Applications Submitted" value={kpis.appsSubmitted} />
        <StatCard label="Under Review" value={kpis.underReview} />
        <StatCard label="Awaiting Documents" value={kpis.awaitingDocs} tone="warning" />
        <StatCard label="Approved Admissions" value={kpis.approved} tone="success" />
        <StatCard label="Rejected Applications" value={kpis.rejected} tone="danger" />
        <StatCard label="Admissions Completed" value={kpis.completed} tone="success" />
        <StatCard label="Conversion Rate" value={`${kpis.conversionRate}%`} meta="Approved + Completed / Total" tone="success" />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Recent Enquiries" subtitle="Latest prospective student records" />
          <div className="divide-y divide-slate-100">
            {filteredEnquiries.slice(0, 5).map((e) => (
              <div key={e.id} className="flex items-center justify-between gap-3 px-5 py-3 text-xs">
                <div>
                  <p className="font-semibold text-slate-900">{e.studentName} · {e.applyingGrade}</p>
                  <p className="text-[11px] text-slate-500">{e.parentName} · <span className="font-mono">{e.enquiryCode}</span></p>
                </div>
                <Badge variant="neutral">{getStageLabel(e.stage)}</Badge>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <CardHeader title="Upcoming & Overdue Follow-ups" subtitle={`Reference date: ${ADM_TODAY}`} />
          <div className="divide-y divide-slate-100">
            {upcomingFollowUps.length === 0 ? (
              <p className="px-5 py-8 text-center text-xs text-slate-500">No pending follow-ups.</p>
            ) : (
              upcomingFollowUps.map((f) => {
                const enq = enquiries.find((e) => e.id === f.enquiryId);
                const overdue = f.scheduledDate < ADM_TODAY;
                return (
                  <div key={f.id} className="flex items-center justify-between gap-3 px-5 py-3 text-xs">
                    <div>
                      <p className="font-semibold text-slate-900">{enq?.studentName ?? f.enquiryId}</p>
                      <p className="text-[11px] text-slate-500">{f.notes}</p>
                    </div>
                    <Badge variant={overdue ? "danger" : "warning"}>
                      {overdue ? `Overdue (${f.scheduledDate})` : f.scheduledDate}
                    </Badge>
                  </div>
                );
              })
            )}
          </div>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader title={`Pending Reviews (${pendingAppReviews.length})`} subtitle="Applications awaiting decision" />
          <div className="divide-y divide-slate-100 text-xs">
            {pendingAppReviews.length === 0 ? (
              <p className="px-5 py-6 text-center text-slate-500">None pending review.</p>
            ) : (
              pendingAppReviews.map((a) => (
                <div key={a.id} className="px-5 py-3">
                  <p className="font-semibold text-slate-900">{a.studentName}</p>
                  <p className="font-mono text-[11px] text-slate-500">{a.applicationRef}</p>
                </div>
              ))
            )}
          </div>
        </Card>

        <Card>
          <CardHeader title={`Incomplete Applications (${incompleteApps.length})`} subtitle="Missing or rejected documents" />
          <div className="divide-y divide-slate-100 text-xs">
            {incompleteApps.length === 0 ? (
              <p className="px-5 py-6 text-center text-slate-500">All documents uploaded.</p>
            ) : (
              incompleteApps.map((a) => (
                <div key={a.id} className="px-5 py-3">
                  <p className="font-semibold text-slate-900">{a.studentName}</p>
                  <p className="text-[11px] text-amber-700">
                    {a.documents.filter((d) => d.status === "not_uploaded" || d.status === "rejected").length} document(s) pending
                  </p>
                </div>
              ))
            )}
          </div>
        </Card>

        <Card>
          <CardHeader title="Recent Activities" subtitle="Audit trail across enquiries" />
          <div className="divide-y divide-slate-100 text-xs">
            {recentActivities.map((act) => (
              <div key={act.id} className="px-5 py-2.5">
                <p className="font-medium text-slate-900">{act.enquiryCode} · {act.action}</p>
                <p className="text-[11px] text-slate-500">{act.details}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
