"use client";

import React, { useState } from "react";
import { CheckCircle2, Eye, UserCheck, X, XCircle } from "lucide-react";
import { useAdmissions } from "@/context/admissions-context";
import { useAcademic } from "@/context/academic-context";
import { useAuth } from "@/context/auth-context";
import type { AdmissionDocStatus } from "@/types/admissions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export function ApplicationsView() {
  const { currentUser } = useAuth();
  const { classSections, students, getClassLabel } = useAcademic();
  const { applications, updateApplicationDoc, reviewApplication, completeAdmissionRegistration } = useAdmissions();

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [reviewNote, setReviewNote] = useState("");
  const [docFileDrafts, setDocFileDrafts] = useState<Record<string, string>>({});
  const [docRemarksDrafts, setDocRemarksDrafts] = useState<Record<string, string>>({});
  const [regClassId, setRegClassId] = useState("");
  const [regStudentId, setRegStudentId] = useState("");
  const [regAdmNo, setRegAdmNo] = useState("");
  const [regRollNo, setRegRollNo] = useState("");
  const [feedback, setFeedback] = useState<{ tone: "ok" | "err"; text: string } | null>(null);

  const app = applications.find((a) => a.id === selectedId) ?? null;
  const isPrincipal = currentUser?.role === "principal";

  return (
    <div className="space-y-4">
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-100 bg-slate-50/70 text-[11px] uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3">Application Ref</th>
                <th className="px-5 py-3">Applicant & Class</th>
                <th className="px-5 py-3">Documents</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Review</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {applications.map((a) => {
                const verifiedCount = a.documents.filter((d) => d.status === "verified").length;
                return (
                  <tr key={a.id} className="hover:bg-slate-50/60">
                    <td className="px-5 py-3.5 font-mono text-slate-700 whitespace-nowrap">{a.applicationRef}</td>
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-slate-900">{a.studentName} · {a.applyingGrade}</p>
                      <p className="text-[11px] text-slate-500">{a.parentName} · {a.phone}</p>
                    </td>
                    <td className="px-5 py-3.5 text-slate-600 tabular-nums">{verifiedCount} / {a.documents.length} verified</td>
                    <td className="px-5 py-3.5">
                      <Badge variant={a.status === "approved" || a.status === "admission_completed" ? "success" : a.status === "rejected" ? "danger" : "warning"}>
                        {a.status.replaceAll("_", " ")}
                      </Badge>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setSelectedId(a.id);
                          setFeedback(null);
                          setRegClassId(classSections.find((c) => c.grade === a.applyingGrade && c.academicYearId === a.applyingAcademicYearId)?.id ?? "");
                          setRegStudentId(`STU-2026-${Math.floor(1100 + Math.random() * 800)}`);
                          setRegAdmNo(`ADM-2026-${Math.floor(400 + Math.random() * 500)}`);
                          setRegRollNo("30");
                        }}
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Open
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      {app ? (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40" onClick={(e) => { if (e.target === e.currentTarget) setSelectedId(null); }}>
          <div className="flex h-full w-full max-w-2xl flex-col border-l border-slate-200 bg-white shadow-xl">
            <div className="flex items-start justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">{app.studentName}</h2>
                <p className="font-mono text-xs text-slate-500">{app.applicationRef} · {app.applyingGrade}</p>
              </div>
              <button type="button" onClick={() => setSelectedId(null)} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 cursor-pointer"><X className="h-4 w-4" /></button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto p-6 text-xs">
              {feedback ? (
                <div className={`rounded-lg border px-3.5 py-2 font-medium ${feedback.tone === "ok" ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-rose-200 bg-rose-50 text-rose-700"}`}>
                  {feedback.text}
                </div>
              ) : null}

              {/* Document Checklist */}
              <div>
                <h3 className="font-semibold text-slate-900">Document Verification Checklist</h3>
                <div className="mt-2 divide-y divide-slate-100 rounded-lg border border-slate-200">
                  {app.documents.map((doc) => (
                    <div key={doc.id} className="space-y-2 px-4 py-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="font-semibold text-slate-900">{doc.title}</p>
                          <p className="text-[11px] text-slate-500">{doc.fileName ?? "No file uploaded"} {doc.remarks ? `· ${doc.remarks}` : ""}</p>
                        </div>
                        <select
                          aria-label={`Status for ${doc.title}`}
                          value={doc.status}
                          onChange={(e) =>
                            updateApplicationDoc(app.id, doc.id, {
                              status: e.target.value as AdmissionDocStatus,
                              remarks: docRemarksDrafts[doc.id] ?? doc.remarks,
                            })
                          }
                          className="h-8 rounded border border-slate-300 bg-white px-2 text-xs"
                        >
                          <option value="not_uploaded">Not Uploaded</option>
                          <option value="uploaded">Uploaded</option>
                          <option value="under_verification">Under Verification</option>
                          <option value="verified">Verified</option>
                          <option value="rejected">Rejected</option>
                        </select>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <input
                          placeholder="Upload filename (.pdf, .jpg, .png)"
                          value={docFileDrafts[doc.id] ?? ""}
                          onChange={(e) => setDocFileDrafts((p) => ({ ...p, [doc.id]: e.target.value }))}
                          className="h-8 flex-1 min-w-[160px] rounded border border-slate-200 px-2.5 text-[11px]"
                        />
                        <input
                          placeholder="Verification remarks"
                          value={docRemarksDrafts[doc.id] ?? doc.remarks ?? ""}
                          onChange={(e) => setDocRemarksDrafts((p) => ({ ...p, [doc.id]: e.target.value }))}
                          className="h-8 flex-1 min-w-[140px] rounded border border-slate-200 px-2.5 text-[11px]"
                        />
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            const fname = (docFileDrafts[doc.id] ?? "").trim();
                            if (fname && !/\.(pdf|jpg|jpeg|png)$/i.test(fname)) {
                              setFeedback({ tone: "err", text: "Unsupported file format. Allowed: .pdf, .jpg, .jpeg, .png." });
                              return;
                            }
                            updateApplicationDoc(app.id, doc.id, {
                              ...(fname ? { fileName: fname, status: "uploaded" as const } : { status: doc.status }),
                              remarks: docRemarksDrafts[doc.id] ?? doc.remarks,
                            });
                            if (fname) setDocFileDrafts((p) => ({ ...p, [doc.id]: "" }));
                            setFeedback({ tone: "ok", text: `Updated ${doc.title}.` });
                          }}
                        >
                          Save
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Principal Approval / Rejection */}
              {app.status !== "admission_completed" ? (
                <div className="space-y-2.5 rounded-lg border border-slate-200 bg-slate-50 p-4">
                  <p className="font-semibold text-slate-900">Application Review (Principal Authority Required)</p>
                  <textarea
                    rows={2}
                    value={reviewNote}
                    onChange={(e) => setReviewNote(e.target.value)}
                    placeholder="Review remarks (mandatory when rejecting)..."
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
                  />
                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      disabled={!isPrincipal}
                      onClick={() => {
                        const res = reviewApplication(app.id, "approved", reviewNote);
                        setFeedback({ tone: res.ok ? "ok" : "err", text: res.ok ? "Application approved by Principal." : res.error ?? "Blocked." });
                      }}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Approve
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      disabled={!isPrincipal}
                      onClick={() => {
                        const res = reviewApplication(app.id, "rejected", reviewNote);
                        setFeedback({ tone: res.ok ? "ok" : "err", text: res.ok ? "Application rejected." : res.error ?? "Blocked." });
                      }}
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      Reject
                    </Button>
                  </div>
                  {!isPrincipal ? (
                    <p className="text-[11px] text-amber-700">Only the Principal can approve or reject applications.</p>
                  ) : null}
                </div>
              ) : null}

              {/* Convert Approved Application -> Phase 4 Student Management */}
              {app.status === "approved" && !app.registeredStudentId ? (
                <div className="space-y-3 rounded-lg border border-emerald-200 bg-emerald-50/70 p-4">
                  <p className="flex items-center gap-1.5 font-semibold text-emerald-900">
                    <UserCheck className="h-4 w-4" />
                    Register Official Student Record (Phase 4 Student Directory)
                  </p>
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    <div>
                      <label className="text-[11px] font-medium text-emerald-900">Target Class & Section (capacity checked)</label>
                      <select value={regClassId} onChange={(e) => setRegClassId(e.target.value)} className="mt-1 h-9 w-full rounded-lg border border-emerald-300 bg-white px-2.5">
                        <option value="">Select available section...</option>
                        {classSections
                          .filter((c) => c.academicYearId === app.applyingAcademicYearId)
                          .map((c) => {
                            const count = students.filter((s) => s.classSectionId === c.id && s.status !== "transferred").length;
                            return (
                              <option key={c.id} value={c.id}>
                                {getClassLabel(c.id)} ({count}/{c.capacity} enrolled)
                              </option>
                            );
                          })}
                      </select>
                    </div>
                    <div>
                      <label className="text-[11px] font-medium text-emerald-900">Student ID</label>
                      <input value={regStudentId} onChange={(e) => setRegStudentId(e.target.value)} className="mt-1 h-9 w-full rounded-lg border border-emerald-300 bg-white px-3" />
                    </div>
                    <div>
                      <label className="text-[11px] font-medium text-emerald-900">Admission Number</label>
                      <input value={regAdmNo} onChange={(e) => setRegAdmNo(e.target.value)} className="mt-1 h-9 w-full rounded-lg border border-emerald-300 bg-white px-3" />
                    </div>
                    <div>
                      <label className="text-[11px] font-medium text-emerald-900">Roll Number</label>
                      <input value={regRollNo} onChange={(e) => setRegRollNo(e.target.value)} className="mt-1 h-9 w-full rounded-lg border border-emerald-300 bg-white px-3" />
                    </div>
                  </div>
                  <Button
                    size="sm"
                    disabled={!regClassId}
                    onClick={() => {
                      const res = completeAdmissionRegistration(app.id, regClassId, regStudentId, regAdmNo, regRollNo);
                      setFeedback({
                        tone: res.ok ? "ok" : "err",
                        text: res.ok
                          ? `Admission completed! Student ${regStudentId} is now live inside Phase 4 Student Management.`
                          : res.error ?? "Failed.",
                      });
                    }}
                  >
                    Confirm & Register Student
                  </Button>
                </div>
              ) : app.registeredStudentId ? (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3.5 text-emerald-900">
                  Registered & linked to Student Management record: <strong className="font-mono">{app.registeredStudentId}</strong>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
