"use client";

import React, { useMemo, useState } from "react";
import { AlertTriangle, Eye, FilePlus2, Plus, Search, X } from "lucide-react";
import { ADM_TODAY, useAdmissions } from "@/context/admissions-context";
import { useAcademic } from "@/context/academic-context";
import { useAuth } from "@/context/auth-context";
import {
  ADMISSION_STAGES,
  ENQUIRY_SOURCES,
  getStageLabel,
  type AdmissionEnquiry,
  type AdmissionStage,
  type EnquirySource,
} from "@/types/admissions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Modal } from "@/components/ui/modal";

export function EnquiriesView() {
  const { users, currentUser } = useAuth();
  const { activeYear } = useAcademic();
  const {
    enquiries,
    createEnquiry,
    updateEnquiryStage,
    assignEnquiryStaff,
    initiateApplicationFromEnquiry,
  } = useAdmissions();

  const staffOptions = useMemo(
    () => users.filter((u) => u.role === "office" || u.role === "principal"),
    [users]
  );

  const [query, setQuery] = useState("");
  const [stageFilter, setStageFilter] = useState<"all" | AdmissionStage>("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [duplicates, setDuplicates] = useState<AdmissionEnquiry[]>([]);
  const [formErr, setFormErr] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [form, setForm] = useState({
    parentName: "",
    phone: "",
    email: "",
    relationship: "Father",
    studentName: "",
    dob: "2016-05-12",
    gender: "Female" as "Male" | "Female" | "Other",
    currentSchool: "",
    applyingGrade: "Grade 5",
    source: "walk_in" as EnquirySource,
    preferredContact: "Phone" as "Phone" | "WhatsApp" | "Email",
    assignedStaffId: "usr-office-01",
    notes: "",
  });

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return enquiries.filter((e) => {
      if (stageFilter !== "all" && e.stage !== stageFilter) return false;
      if (!q) return true;
      return (
        e.enquiryCode.toLowerCase().includes(q) ||
        e.studentName.toLowerCase().includes(q) ||
        e.parentName.toLowerCase().includes(q) ||
        e.phone.toLowerCase().includes(q)
      );
    });
  }, [enquiries, query, stageFilter]);

  const selected = enquiries.find((e) => e.id === selectedId) ?? null;

  const submitCreate = (allowDuplicate: boolean) => {
    setFormErr(null);
    const res = createEnquiry(
      {
        ...form,
        applyingAcademicYearId: activeYear.id,
        enquiryDate: ADM_TODAY,
        stage: "new_enquiry",
      },
      allowDuplicate
    );
    if (!res.ok) {
      if (res.duplicateMatches?.length) {
        setDuplicates(res.duplicateMatches);
      } else {
        setFormErr(res.error ?? "Failed to create enquiry.");
      }
      return;
    }
    setDuplicates([]);
    setFormErr(null);
    setCreateOpen(false);
    setFeedback("Enquiry registered successfully.");
    setForm({ ...form, parentName: "", phone: "", email: "", studentName: "", notes: "", currentSchool: "" });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search ID, student, parent, phone..."
              className="h-9 w-64 rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-xs"
            />
          </div>
          <select
            aria-label="Filter stage"
            value={stageFilter}
            onChange={(e) => setStageFilter(e.target.value as "all" | AdmissionStage)}
            className="h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-xs"
          >
            <option value="all">All Stages</option>
            {ADMISSION_STAGES.map((s) => (
              <option key={s.id} value={s.id}>{s.label}</option>
            ))}
          </select>
        </div>
        <Button size="sm" onClick={() => { setDuplicates([]); setCreateOpen(true); }}>
          <Plus className="h-4 w-4" />
          New Enquiry
        </Button>
      </div>

      {feedback ? (
        <div className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs text-slate-800">{feedback}</div>
      ) : null}

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-100 bg-slate-50/70 text-[11px] uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3">Enquiry ID</th>
                <th className="px-5 py-3">Student & Parent</th>
                <th className="px-5 py-3">Class</th>
                <th className="px-5 py-3">Assigned</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Follow-up</th>
                <th className="px-5 py-3 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((e) => (
                <tr key={e.id} className="hover:bg-slate-50/60">
                  <td className="px-5 py-3.5 font-mono text-slate-600 whitespace-nowrap">{e.enquiryCode}</td>
                  <td className="px-5 py-3.5">
                    <p className="font-semibold text-slate-900">{e.studentName}</p>
                    <p className="text-[11px] text-slate-500">{e.parentName} · {e.phone}</p>
                  </td>
                  <td className="px-5 py-3.5 text-slate-700">{e.applyingGrade}</td>
                  <td className="px-5 py-3.5 text-slate-600">
                    {users.find((u) => u.id === e.assignedStaffId)?.fullName ?? "Unassigned"}
                  </td>
                  <td className="px-5 py-3.5">
                    <Badge variant={e.stage === "approved" || e.stage === "admission_completed" ? "success" : e.stage === "rejected" ? "danger" : "neutral"}>
                      {getStageLabel(e.stage)}
                    </Badge>
                  </td>
                  <td className="px-5 py-3.5 text-slate-600 whitespace-nowrap">{e.nextFollowUpDate ?? "—"}</td>
                  <td className="px-5 py-3.5 text-right">
                    <Button variant="outline" size="sm" onClick={() => setSelectedId(e.id)}>
                      <Eye className="h-3.5 w-3.5" />
                      Open
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Register Enquiry Modal with Duplicate Check */}
      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Register Admission Enquiry" size="lg">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submitCreate(false);
          }}
          className="space-y-4 text-xs"
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <div><label className="font-medium text-slate-700">Parent / Guardian Name *</label><input required value={form.parentName} onChange={(e) => setForm({ ...form, parentName: e.target.value })} className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3" /></div>
            <div><label className="font-medium text-slate-700">Phone Number *</label><input required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3" /></div>
            <div><label className="font-medium text-slate-700">Email</label><input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3" /></div>
            <div><label className="font-medium text-slate-700">Prospective Student Name *</label><input required value={form.studentName} onChange={(e) => setForm({ ...form, studentName: e.target.value })} className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3" /></div>
            <div><label className="font-medium text-slate-700">Applying Class *</label><input required value={form.applyingGrade} onChange={(e) => setForm({ ...form, applyingGrade: e.target.value })} className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3" /></div>
            <div><label className="font-medium text-slate-700">Enquiry Source</label><select value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value as EnquirySource })} className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5">{ENQUIRY_SOURCES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</select></div>
            <div><label className="font-medium text-slate-700">Assigned Staff</label><select value={form.assignedStaffId} onChange={(e) => setForm({ ...form, assignedStaffId: e.target.value })} className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5">{staffOptions.map((u) => <option key={u.id} value={u.id}>{u.fullName}</option>)}</select></div>
            <div><label className="font-medium text-slate-700">Date of Birth</label><input type="date" value={form.dob} onChange={(e) => setForm({ ...form, dob: e.target.value })} className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3" /></div>
          </div>
          <div><label className="font-medium text-slate-700">Enquiry Notes</label><textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" /></div>

          {formErr ? (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-rose-700">{formErr}</div>
          ) : null}

          {duplicates.length > 0 ? (
            <div className="space-y-2 rounded-lg border border-amber-300 bg-amber-50 p-3.5 text-amber-900">
              <div className="flex items-start gap-2 font-semibold">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>Possible Duplicate Enquiry Detected ({duplicates.length})</span>
              </div>
              {duplicates.map((d) => (
                <p key={d.id} className="text-[11px]">
                  • {d.enquiryCode} — {d.studentName} (Parent: {d.parentName}, {d.phone})
                </p>
              ))}
              <div className="flex justify-end gap-2 pt-1">
                <Button variant="outline" size="sm" onClick={() => setDuplicates([])}>Edit Details</Button>
                <Button size="sm" onClick={() => submitCreate(true)}>Confirm & Create Anyway</Button>
              </div>
            </div>
          ) : null}

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
            <Button variant="outline" size="sm" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button type="submit" size="sm">Register Enquiry</Button>
          </div>
        </form>
      </Modal>

      {/* Enquiry Details Drawer */}
      {selected ? (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40" onClick={(e) => { if (e.target === e.currentTarget) setSelectedId(null); }}>
          <div className="flex h-full w-full max-w-lg flex-col border-l border-slate-200 bg-white shadow-xl">
            <div className="flex items-start justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">{selected.studentName}</h2>
                <p className="font-mono text-xs text-slate-500">{selected.enquiryCode}</p>
              </div>
              <button type="button" onClick={() => setSelectedId(null)} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 cursor-pointer"><X className="h-4 w-4" /></button>
            </div>
            <div className="flex-1 space-y-5 overflow-y-auto p-6 text-xs">
              <div className="grid grid-cols-2 gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4">
                <div><span className="text-slate-500">Guardian</span><p className="font-semibold text-slate-900">{selected.parentName}</p></div>
                <div><span className="text-slate-500">Phone</span><p className="font-medium text-slate-900">{selected.phone}</p></div>
                <div><span className="text-slate-500">Applying Class</span><p className="font-medium text-slate-900">{selected.applyingGrade}</p></div>
                <div><span className="text-slate-500">Source</span><p className="capitalize font-medium text-slate-900">{selected.source.replace("_", " ")}</p></div>
              </div>

              <div className="space-y-2">
                <label className="font-semibold text-slate-800">Pipeline Stage</label>
                <select
                  value={selected.stage}
                  onChange={(e) => {
                    const res = updateEnquiryStage(selected.id, e.target.value as AdmissionStage);
                    if (!res.ok) setFeedback(res.error ?? "Blocked.");
                  }}
                  className="h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5"
                >
                  {ADMISSION_STAGES.map((s) => (
                    <option key={s.id} value={s.id} disabled={s.id === "admission_completed" || (s.id === "approved" && currentUser?.role !== "principal")}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <label className="font-semibold text-slate-800">Assigned Staff</label>
                <select
                  value={selected.assignedStaffId}
                  onChange={(e) => assignEnquiryStaff(selected.id, e.target.value)}
                  className="h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5"
                >
                  {staffOptions.map((u) => <option key={u.id} value={u.id}>{u.fullName}</option>)}
                </select>
              </div>

              {!selected.linkedApplicationId ? (
                <Button
                  size="sm"
                  onClick={() => {
                    const res = initiateApplicationFromEnquiry(selected.id);
                    setFeedback(res.ok ? `Application ${res.application?.applicationRef} initiated.` : res.error ?? "Error");
                  }}
                >
                  <FilePlus2 className="h-4 w-4" />
                  Initiate Application
                </Button>
              ) : (
                <Badge variant="success">Application Linked</Badge>
              )}

              <div>
                <p className="font-semibold text-slate-800">Audit History</p>
                <div className="mt-2 divide-y divide-slate-100 rounded-lg border border-slate-200">
                  {selected.auditHistory.map((h) => (
                    <div key={h.id} className="px-3.5 py-2.5">
                      <p className="font-semibold text-slate-900">{h.action}</p>
                      <p className="text-[11px] text-slate-600">{h.details}</p>
                      <p className="text-[10px] text-slate-400">{h.actorName}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
