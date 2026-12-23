"use client";

import React, { useState } from "react";
import { RotateCcw } from "lucide-react";
import { useAdmissions } from "@/context/admissions-context";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { AdmissionsDashboardView } from "./admissions-dashboard-view";
import { EnquiriesView } from "./enquiries-view";
import { PipelineView } from "./pipeline-view";
import { FollowUpsView } from "./followups-view";
import { ApplicationsView } from "./applications-view";
import { AdmissionReportsView } from "./admission-reports-view";

type AdmTab = "dashboard" | "enquiries" | "pipeline" | "followups" | "applications" | "reports";

export function AdmissionsHub() {
  const { resetAdmissionsData } = useAdmissions();
  const [tab, setTab] = useState<AdmTab>("dashboard");

  const tabs: { id: AdmTab; label: string }[] = [
    { id: "dashboard", label: "Dashboard" },
    { id: "enquiries", label: "Enquiries" },
    { id: "pipeline", label: "Pipeline (12 Stages)" },
    { id: "followups", label: "Follow-Ups" },
    { id: "applications", label: "Applications & Registration" },
    { id: "reports", label: "Reports & Zoya Templates" },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-medium text-slate-500">
            Complete Enquiry → Application → Approval → Phase 4 Student Registration Workflow
          </p>
          <h1 className="mt-0.5 text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">
            Admission Management
          </h1>
        </div>
        <Button variant="outline" size="sm" onClick={resetAdmissionsData}>
          <RotateCcw className="h-3.5 w-3.5" />
          Reset Preview Data
        </Button>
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

      {tab === "dashboard" ? <AdmissionsDashboardView /> : null}
      {tab === "enquiries" ? <EnquiriesView /> : null}
      {tab === "pipeline" ? <PipelineView /> : null}
      {tab === "followups" ? <FollowUpsView /> : null}
      {tab === "applications" ? <ApplicationsView /> : null}
      {tab === "reports" ? <AdmissionReportsView /> : null}
    </div>
  );
}
