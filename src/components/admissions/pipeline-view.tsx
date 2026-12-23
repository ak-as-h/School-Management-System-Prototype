"use client";

import React, { useState } from "react";
import { useAdmissions } from "@/context/admissions-context";
import { useAuth } from "@/context/auth-context";
import { ADMISSION_STAGES, getStageLabel, type AdmissionStage } from "@/types/admissions";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

export function PipelineView() {
  const { currentUser } = useAuth();
  const { enquiries, updateEnquiryStage } = useAdmissions();
  const [view, setView] = useState<"board" | "list">("board");
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs text-slate-500">
          12-stage admission pipeline. Setting &quot;Admission Completed&quot; directly is blocked until student registration is confirmed.
        </p>
        <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-xs">
          <button type="button" onClick={() => setView("board")} className={cn("rounded-md px-2.5 py-1 font-medium cursor-pointer", view === "board" ? "bg-[#0f2942] text-white" : "text-slate-600")}>Pipeline View</button>
          <button type="button" onClick={() => setView("list")} className={cn("rounded-md px-2.5 py-1 font-medium cursor-pointer", view === "list" ? "bg-[#0f2942] text-white" : "text-slate-600")}>List View</button>
        </div>
      </div>

      {error ? (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2 text-xs text-rose-700">{error}</div>
      ) : null}

      {view === "board" ? (
        <div className="flex gap-3 overflow-x-auto pb-3">
          {ADMISSION_STAGES.map((stage) => {
            const items = enquiries.filter((e) => e.stage === stage.id);
            return (
              <div key={stage.id} className="w-60 shrink-0 rounded-xl border border-slate-200 bg-slate-100/70 p-3">
                <div className="mb-2.5 flex items-center justify-between gap-2">
                  <p className="truncate text-[11px] font-semibold text-slate-800">{stage.label}</p>
                  <Badge variant="neutral">{items.length}</Badge>
                </div>
                <div className="space-y-2">
                  {items.length === 0 ? (
                    <p className="rounded-lg border border-dashed border-slate-300 bg-white/60 py-4 text-center text-[11px] text-slate-400">Empty</p>
                  ) : (
                    items.map((item) => (
                      <div key={item.id} className="rounded-lg border border-slate-200 bg-white p-3 text-xs shadow-xs">
                        <p className="font-semibold text-slate-900">{item.studentName}</p>
                        <p className="mt-0.5 text-[11px] text-slate-500">{item.applyingGrade} · {item.parentName}</p>
                        <p className="font-mono text-[10px] text-slate-400">{item.enquiryCode}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-100 bg-slate-50/70 text-[11px] uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3">Enquiry</th>
                  <th className="px-5 py-3">Class</th>
                  <th className="px-5 py-3">Current Stage</th>
                  <th className="px-5 py-3">Update Stage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {enquiries.map((e) => (
                  <tr key={e.id}>
                    <td className="px-5 py-3 font-semibold text-slate-900">{e.studentName} <span className="font-mono font-normal text-slate-400">({e.enquiryCode})</span></td>
                    <td className="px-5 py-3 text-slate-600">{e.applyingGrade}</td>
                    <td className="px-5 py-3"><Badge variant="neutral">{getStageLabel(e.stage)}</Badge></td>
                    <td className="px-5 py-3">
                      <select
                        value={e.stage}
                        onChange={(ev) => {
                          setError(null);
                          const res = updateEnquiryStage(e.id, ev.target.value as AdmissionStage);
                          if (!res.ok) setError(res.error ?? "Stage change blocked.");
                        }}
                        className="h-8 rounded border border-slate-300 bg-white px-2 text-xs"
                      >
                        {ADMISSION_STAGES.map((s) => (
                          <option
                            key={s.id}
                            value={s.id}
                            disabled={s.id === "admission_completed" || (s.id === "approved" && currentUser?.role !== "principal")}
                          >
                            {s.label}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
