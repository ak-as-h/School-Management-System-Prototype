"use client";

import React, { useMemo } from "react";
import { AlertTriangle, Download, Printer } from "lucide-react";
import { useAdmissions } from "@/context/admissions-context";
import { useAuth } from "@/context/auth-context";
import { ENQUIRY_SOURCES } from "@/types/admissions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";

function csvCell(v: string): string {
  const safe = /^[=+\-@\t\r]/.test(v) ? `'${v}` : v;
  return `"${safe.replaceAll('"', '""')}"`;
}

export function AdmissionReportsView() {
  const { users } = useAuth();
  const { enquiries, applications, followUps, commsEvents } = useAdmissions();

  const bySource = useMemo(
    () =>
      ENQUIRY_SOURCES.map((s) => ({
        label: s.label,
        count: enquiries.filter((e) => e.source === s.id).length,
      })).filter((x) => x.count > 0),
    [enquiries]
  );

  const byGrade = useMemo(() => {
    const map: Record<string, number> = {};
    for (const e of enquiries) {
      map[e.applyingGrade] = (map[e.applyingGrade] ?? 0) + 1;
    }
    return Object.entries(map);
  }, [enquiries]);

  const byStaff = useMemo(() => {
    const map: Record<string, number> = {};
    for (const e of enquiries) {
      map[e.assignedStaffId] = (map[e.assignedStaffId] ?? 0) + 1;
    }
    return Object.entries(map).map(([id, count]) => ({
      name: users.find((u) => u.id === id)?.fullName ?? id,
      count,
    }));
  }, [enquiries, users]);

  const exportCsv = () => {
    const header = ["Enquiry ID", "Student", "Parent", "Class", "Source", "Stage"];
    const rows = enquiries.map((e) => [e.enquiryCode, e.studentName, e.parentName, e.applyingGrade, e.source, e.stage]);
    const csv = [header, ...rows].map((r) => r.map(csvCell).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "admission-report.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const approvedCount = applications.filter((a) => a.status === "approved" || a.status === "admission_completed").length;
  const rejectedCount = applications.filter((a) => a.status === "rejected").length;
  const pendingFollowUps = followUps.filter((f) => f.status === "pending").length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="outline" size="sm" onClick={exportCsv}><Download className="h-3.5 w-3.5" />Export CSV</Button>
        <Button variant="outline" size="sm" onClick={() => window.print()}><Printer className="h-3.5 w-3.5" />Print</Button>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <Card>
          <CardHeader title="Enquiries by Source" />
          <div className="divide-y divide-slate-100 text-xs">
            {bySource.map((s) => (
              <div key={s.label} className="flex justify-between px-5 py-2.5">
                <span className="text-slate-700">{s.label}</span>
                <Badge variant="neutral">{s.count}</Badge>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <CardHeader title="Enquiries by Class" />
          <div className="divide-y divide-slate-100 text-xs">
            {byGrade.map(([grade, count]) => (
              <div key={grade} className="flex justify-between px-5 py-2.5">
                <span className="text-slate-700">{grade}</span>
                <Badge variant="neutral">{count}</Badge>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <CardHeader title="Staff Performance & Summary" />
          <CardBody className="space-y-2 text-xs">
            {byStaff.map((s) => (
              <div key={s.name} className="flex justify-between">
                <span className="text-slate-700">{s.name}</span>
                <span className="font-semibold text-slate-900 tabular-nums">{s.count} enquiries</span>
              </div>
            ))}
            <div className="mt-3 space-y-1 border-t border-slate-100 pt-2.5 text-[11px] text-slate-600">
              <p>Pending Follow-ups: <strong>{pendingFollowUps}</strong></p>
              <p>Approved Admissions: <strong>{approvedCount}</strong></p>
              <p>Rejected Applications: <strong>{rejectedCount}</strong></p>
            </div>
          </CardBody>
        </Card>
      </div>

      {/* Zoya Admission Comms Readiness Notice */}
      <Card>
        <CardHeader title="Zoya Admission WhatsApp Templates" subtitle="Reusing Phase 5 Zoya integration — awaiting Meta template approval" />
        <CardBody className="space-y-3 text-xs">
          <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-amber-900">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              Admission-specific templates (enquiry acknowledgement, application submission, missing document reminder, status update, appointment confirmation, follow-up reminder) require Meta Business Manager approval before live sending via Zoya. No unapproved messages are sent.
            </span>
          </div>
          <p className="text-slate-500">Queued preview admission comms events: <strong>{commsEvents.length}</strong></p>
        </CardBody>
      </Card>
    </div>
  );
}
