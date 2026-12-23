"use client";

import React, { useState } from "react";
import { ArrowRightLeft, CheckCircle2, FileText, Pencil, Upload, X } from "lucide-react";
import { useAcademic } from "@/context/academic-context";
import { formatShortDate } from "@/lib/utils";
import type { StudentDocument, StudentRecord, StudentStatus } from "@/types/academic";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

type ProfileTab = "personal" | "academic" | "guardian" | "documents" | "history";

export function StudentProfileModal({
  studentId,
  canEdit,
  onClose,
}: {
  studentId: string | null;
  canEdit: boolean;
  onClose: () => void;
}) {
  const {
    students,
    classSections,
    academicYears,
    getClassLabel,
    getYearLabel,
    updateStudent,
    changeStudentStatus,
    addStudentDocument,
    toggleDocumentVerified,
    transferOrPromoteStudent,
  } = useAcademic();

  const [tab, setTab] = useState<ProfileTab>("personal");
  const [editingPersonal, setEditingPersonal] = useState(false);
  const [phoneDraft, setPhoneDraft] = useState("");
  const [addressDraft, setAddressDraft] = useState("");
  const [bloodDraft, setBloodDraft] = useState("");

  const [docTitle, setDocTitle] = useState("");
  const [docCategory, setDocCategory] = useState<StudentDocument["category"]>("birth_certificate");
  const [docFileName, setDocFileName] = useState("");

  const [statusDraft, setStatusDraft] = useState<StudentStatus>("active");
  const [statusNote, setStatusNote] = useState("");
  const [targetClassId, setTargetClassId] = useState("");
  const [targetYearId, setTargetYearId] = useState("");
  const [moveMode, setMoveMode] = useState<"Promoted" | "Transferred">("Promoted");
  const [feedback, setFeedback] = useState<string | null>(null);

  if (!studentId) return null;
  const student: StudentRecord | undefined = students.find((s) => s.id === studentId);
  if (!student) return null;

  const statusTone = (st: StudentStatus) =>
    st === "active"
      ? "success"
      : st === "pending"
      ? "warning"
      : st === "transferred" || st === "inactive"
      ? "danger"
      : "info";

  const tabs: { id: ProfileTab; label: string }[] = [
    { id: "personal", label: "Personal" },
    { id: "academic", label: "Academic" },
    { id: "guardian", label: "Guardian" },
    { id: "documents", label: `Documents (${student.documents.length})` },
    { id: "history", label: "History & Activity" },
  ];

  const startEditPersonal = () => {
    setPhoneDraft(student.phone ?? "");
    setAddressDraft(student.address);
    setBloodDraft(student.bloodGroup ?? "");
    setEditingPersonal(true);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-[1px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex h-full w-full max-w-2xl flex-col border-l border-slate-200 bg-white shadow-xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-4">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#0f2942] text-sm font-semibold text-white">
              {student.avatarInitials}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-semibold text-slate-900">{student.fullName}</h2>
                <Badge variant={statusTone(student.status)}>{student.status}</Badge>
              </div>
              <p className="mt-0.5 text-xs text-slate-500">
                <span className="font-mono">{student.studentId}</span> · {getClassLabel(student.classSectionId)} · Roll {student.rollNumber}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close student profile"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 overflow-x-auto border-b border-slate-200 bg-slate-50 px-4 py-2">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setTab(t.id);
                setFeedback(null);
              }}
              className={
                "shrink-0 rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer " +
                (tab === t.id ? "bg-[#0f2942] text-white" : "text-slate-600 hover:bg-slate-200/70")
              }
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 space-y-5 overflow-y-auto p-6">
          {feedback ? (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-medium text-emerald-800">
              {feedback}
            </div>
          ) : null}

          {tab === "personal" ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-900">Personal Information</h3>
                {canEdit && !editingPersonal ? (
                  <Button variant="outline" size="sm" onClick={startEditPersonal}>
                    <Pencil className="h-3.5 w-3.5" />
                    Edit
                  </Button>
                ) : null}
              </div>

              {editingPersonal ? (
                <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs">
                  <div>
                    <label className="font-medium text-slate-700">Phone</label>
                    <input
                      value={phoneDraft}
                      onChange={(e) => setPhoneDraft(e.target.value)}
                      className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-3 text-xs"
                    />
                  </div>
                  <div>
                    <label className="font-medium text-slate-700">Blood Group</label>
                    <input
                      value={bloodDraft}
                      onChange={(e) => setBloodDraft(e.target.value)}
                      className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-3 text-xs"
                    />
                  </div>
                  <div>
                    <label className="font-medium text-slate-700">Address</label>
                    <textarea
                      rows={2}
                      value={addressDraft}
                      onChange={(e) => setAddressDraft(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button variant="outline" size="sm" onClick={() => setEditingPersonal(false)}>
                      Cancel
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => {
                        const res = updateStudent(
                          student.id,
                          { phone: phoneDraft, address: addressDraft, bloodGroup: bloodDraft },
                          "Updated personal contact and address."
                        );
                        setFeedback(res.ok ? "Personal details saved and logged." : res.error ?? "Error");
                        setEditingPersonal(false);
                      }}
                    >
                      Save
                    </Button>
                  </div>
                </div>
              ) : (
                <dl className="grid grid-cols-2 gap-4 rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs">
                  <div>
                    <dt className="text-slate-500">Full Name</dt>
                    <dd className="mt-0.5 font-medium text-slate-900">{student.fullName}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Date of Birth</dt>
                    <dd className="mt-0.5 font-medium text-slate-900">{student.dob}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Gender</dt>
                    <dd className="mt-0.5 font-medium text-slate-900">{student.gender}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Blood Group</dt>
                    <dd className="mt-0.5 font-medium text-slate-900">{student.bloodGroup ?? "—"}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Contact Phone</dt>
                    <dd className="mt-0.5 font-medium text-slate-900">{student.phone ?? "—"}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Email</dt>
                    <dd className="mt-0.5 font-medium text-slate-900 break-all">{student.email ?? "—"}</dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-slate-500">Residential Address</dt>
                    <dd className="mt-0.5 font-medium text-slate-900">{student.address}</dd>
                  </div>
                </dl>
              )}
            </div>
          ) : null}

          {tab === "academic" ? (
            <div className="space-y-5">
              <dl className="grid grid-cols-2 gap-4 rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs">
                <div>
                  <dt className="text-slate-500">Student ID</dt>
                  <dd className="mt-0.5 font-mono font-medium text-slate-900">{student.studentId}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Admission Number</dt>
                  <dd className="mt-0.5 font-mono font-medium text-slate-900">{student.admissionNumber}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Admission Date</dt>
                  <dd className="mt-0.5 font-medium text-slate-900">{student.admissionDate}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Academic Year</dt>
                  <dd className="mt-0.5 font-medium text-slate-900">{getYearLabel(student.academicYearId)}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Class & Section</dt>
                  <dd className="mt-0.5 font-medium text-slate-900">{getClassLabel(student.classSectionId)}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Roll Number</dt>
                  <dd className="mt-0.5 font-medium text-slate-900">{student.rollNumber}</dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-slate-500">Previous School</dt>
                  <dd className="mt-0.5 font-medium text-slate-900">{student.previousSchool ?? "—"}</dd>
                </div>
              </dl>

              {canEdit ? (
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2.5 rounded-lg border border-slate-200 p-4 text-xs">
                    <p className="font-semibold text-slate-900">Update Student Status</p>
                    <select
                      value={statusDraft}
                      onChange={(e) => setStatusDraft(e.target.value as StudentStatus)}
                      className="h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs"
                    >
                      <option value="active">Active</option>
                      <option value="pending">Pending</option>
                      <option value="inactive">Inactive</option>
                      <option value="transferred">Transferred</option>
                      <option value="graduated">Graduated</option>
                    </select>
                    <input
                      value={statusNote}
                      onChange={(e) => setStatusNote(e.target.value)}
                      placeholder="Reason / note"
                      className="h-9 w-full rounded-lg border border-slate-300 px-3 text-xs"
                    />
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        const res = changeStudentStatus(student.id, statusDraft, statusNote);
                        setFeedback(res.ok ? `Status updated to ${statusDraft}.` : res.error ?? "Error");
                        setStatusNote("");
                      }}
                    >
                      Apply Status
                    </Button>
                  </div>

                  <div className="space-y-2.5 rounded-lg border border-slate-200 p-4 text-xs">
                    <p className="flex items-center gap-1.5 font-semibold text-slate-900">
                      <ArrowRightLeft className="h-3.5 w-3.5 text-[#0f2942]" />
                      Promote / Transfer Section
                    </p>
                    <select
                      value={moveMode}
                      onChange={(e) => setMoveMode(e.target.value as "Promoted" | "Transferred")}
                      className="h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs"
                    >
                      <option value="Promoted">Promote to Class</option>
                      <option value="Transferred">Transfer Section</option>
                    </select>
                    <select
                      value={targetYearId}
                      onChange={(e) => setTargetYearId(e.target.value)}
                      className="h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs"
                    >
                      <option value="">Select Academic Year...</option>
                      {academicYears.map((y) => (
                        <option key={y.id} value={y.id}>{y.label}</option>
                      ))}
                    </select>
                    <select
                      value={targetClassId}
                      onChange={(e) => setTargetClassId(e.target.value)}
                      className="h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs"
                    >
                      <option value="">Select Target Class-Section...</option>
                      {classSections.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.grade}-{c.section} ({getYearLabel(c.academicYearId)})
                        </option>
                      ))}
                    </select>
                    <Button
                      size="sm"
                      disabled={!targetClassId || !targetYearId}
                      onClick={() => {
                        const res = transferOrPromoteStudent(
                          student.id,
                          targetClassId,
                          targetYearId,
                          moveMode,
                          ""
                        );
                        setFeedback(res.ok ? `Student ${moveMode.toLowerCase()} cleanly (history preserved).` : res.error ?? "Error");
                      }}
                    >
                      Record {moveMode}
                    </Button>
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}

          {tab === "guardian" ? (
            <dl className="grid grid-cols-2 gap-4 rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs">
              <div>
                <dt className="text-slate-500">Guardian Name</dt>
                <dd className="mt-0.5 font-medium text-slate-900">{student.guardianName}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Relationship</dt>
                <dd className="mt-0.5 font-medium text-slate-900">{student.guardianRelationship}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Phone Number</dt>
                <dd className="mt-0.5 font-medium text-slate-900">{student.guardianPhone}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Emergency Contact</dt>
                <dd className="mt-0.5 font-medium text-slate-900">{student.emergencyContact}</dd>
              </div>
              <div className="col-span-2">
                <dt className="text-slate-500">Email</dt>
                <dd className="mt-0.5 font-medium text-slate-900">{student.guardianEmail}</dd>
              </div>
              <div className="col-span-2">
                <dt className="text-slate-500">Address</dt>
                <dd className="mt-0.5 font-medium text-slate-900">{student.guardianAddress}</dd>
              </div>
            </dl>
          ) : null}

          {tab === "documents" ? (
            <div className="space-y-4">
              {student.documents.length === 0 ? (
                <p className="rounded-lg border border-dashed border-slate-300 bg-slate-50 py-8 text-center text-xs text-slate-500">
                  No documents uploaded for this student yet.
                </p>
              ) : (
                <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
                  {student.documents.map((doc) => (
                    <div key={doc.id} className="flex items-center justify-between gap-3 px-4 py-3 text-xs">
                      <div className="flex items-start gap-2.5">
                        <FileText className="mt-0.5 h-4 w-4 text-[#0f2942]" />
                        <div>
                          <p className="font-semibold text-slate-900">{doc.title}</p>
                          <p className="text-[11px] text-slate-500">
                            {doc.fileName} · Uploaded {doc.uploadedAt} by {doc.uploadedBy}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant={doc.verified ? "success" : "warning"}>
                          {doc.verified ? "Verified" : "Unverified"}
                        </Badge>
                        {canEdit ? (
                          <button
                            type="button"
                            onClick={() => toggleDocumentVerified(student.id, doc.id)}
                            className="text-slate-400 hover:text-emerald-700 cursor-pointer"
                            title="Toggle verified"
                          >
                            <CheckCircle2 className="h-4 w-4" />
                          </button>
                        ) : null}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {canEdit ? (
                <div className="space-y-2.5 rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs">
                  <p className="flex items-center gap-1.5 font-semibold text-slate-900">
                    <Upload className="h-3.5 w-3.5 text-[#0f2942]" />
                    Register Document Metadata (Preview)
                  </p>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <select
                      value={docCategory}
                      onChange={(e) => setDocCategory(e.target.value as StudentDocument["category"])}
                      className="h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-xs"
                    >
                      <option value="photograph">Student Photograph</option>
                      <option value="birth_certificate">Birth Certificate</option>
                      <option value="previous_records">Previous Academic Records</option>
                      <option value="transfer_certificate">Transfer Certificate</option>
                      <option value="other">Other Document</option>
                    </select>
                    <input
                      value={docTitle}
                      onChange={(e) => setDocTitle(e.target.value)}
                      placeholder="Document title"
                      className="h-9 rounded-lg border border-slate-300 bg-white px-3 text-xs"
                    />
                  </div>
                  <input
                    value={docFileName}
                    onChange={(e) => setDocFileName(e.target.value)}
                    placeholder="Filename (e.g., birth_certificate.pdf)"
                    className="h-9 w-full rounded-lg border border-slate-300 bg-white px-3 text-xs"
                  />
                  <Button
                    size="sm"
                    disabled={!docTitle.trim() || !docFileName.trim()}
                    onClick={() => {
                      addStudentDocument(student.id, {
                        category: docCategory,
                        title: docTitle.trim(),
                        fileName: docFileName.trim(),
                        verified: false,
                      });
                      setDocTitle("");
                      setDocFileName("");
                      setFeedback("Document metadata added (real file storage connects with backend DB).");
                    }}
                  >
                    Add Document
                  </Button>
                </div>
              ) : null}
            </div>
          ) : null}

          {tab === "history" ? (
            <div className="space-y-5">
              <div>
                <h3 className="text-xs font-semibold text-slate-900">Academic Progression History</h3>
                <div className="mt-2 divide-y divide-slate-100 rounded-lg border border-slate-200">
                  {student.academicHistory.map((h, i) => (
                    <div key={i} className="flex items-start justify-between gap-2 px-4 py-3 text-xs">
                      <div>
                        <p className="font-semibold text-slate-900">
                          {h.classSectionLabel} · {h.academicYearLabel}
                        </p>
                        <p className="text-[11px] text-slate-500">{h.note}</p>
                      </div>
                      <div className="text-right">
                        <Badge variant="neutral">{h.status}</Badge>
                        <p className="mt-1 text-[10px] text-slate-400">{h.recordedAt}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="text-xs font-semibold text-slate-900">Activity Log</h3>
                {student.activityLog.length === 0 ? (
                  <p className="mt-2 text-xs text-slate-500">No logged changes yet.</p>
                ) : (
                  <div className="mt-2 divide-y divide-slate-100 rounded-lg border border-slate-200">
                    {student.activityLog.map((log) => (
                      <div key={log.id} className="px-4 py-2.5 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-slate-900">{log.action}</span>
                          <span className="text-[10px] text-slate-400">{formatShortDate(log.timestamp)}</span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-slate-600">{log.details}</p>
                        <p className="text-[10px] text-slate-400">By {log.actorName}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
