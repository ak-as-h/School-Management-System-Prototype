"use client";

import React, { useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { useAcademic } from "@/context/academic-context";
import { useAuth } from "@/context/auth-context";
import type { AssignmentRecord } from "@/types/academic";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Modal } from "@/components/ui/modal";
import { StatCard } from "@/components/ui/stat-card";

export function HomeworkView({
  mode = "teacher",
  scopedStudentId,
}: {
  mode?: "admin" | "teacher" | "readonly";
  scopedStudentId?: string;
}) {
  const { currentUser } = useAuth();
  const {
    assignments,
    classSections,
    subjects,
    students,
    activeYear,
    getClassLabel,
    getSubjectName,
    createAssignment,
    cancelAssignment,
    reviewSubmission,
  } = useAcademic();

  const [createOpen, setCreateOpen] = useState(false);
  const [reviewAsg, setReviewAsg] = useState<AssignmentRecord | null>(null);
  const [marksDraft, setMarksDraft] = useState<Record<string, string>>({});
  const [feedbackDraft, setFeedbackDraft] = useState<Record<string, string>>({});
  const [form, setForm] = useState({
    classSectionId: "cls-26-8a",
    subjectId: "sub-math-8",
    title: "",
    description: "",
    attachmentName: "",
    dueDate: "2027-01-05",
    maxMarks: "20",
  });

  const visibleAssignments = useMemo(() => {
    if (mode === "readonly" && scopedStudentId) {
      const stu = students.find((s) => s.id === scopedStudentId);
      if (!stu) return [];
      return assignments.filter((a) => a.classSectionId === stu.classSectionId);
    }
    if (mode === "teacher" && currentUser) {
      return assignments.filter((a) => a.teacherId === currentUser.id);
    }
    return assignments;
  }, [assignments, mode, scopedStudentId, students, currentUser]);

  const metrics = useMemo(() => {
    const subs = visibleAssignments.flatMap((a) => a.submissions);
    return {
      total: visibleAssignments.length,
      pending: subs.filter((s) => s.status === "pending").length,
      submitted: subs.filter((s) => s.status === "submitted").length,
      reviewed: subs.filter((s) => s.status === "reviewed").length,
      overdue: subs.filter((s) => s.status === "overdue").length,
    };
  }, [visibleAssignments]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    createAssignment({
      academicYearId: activeYear.id,
      classSectionId: form.classSectionId,
      subjectId: form.subjectId,
      teacherId: currentUser.id,
      title: form.title,
      description: form.description,
      attachmentName: form.attachmentName || undefined,
      assignedDate: new Date().toISOString().slice(0, 10),
      dueDate: form.dueDate,
      maxMarks: Math.max(5, Number(form.maxMarks) || 20),
    });
    setCreateOpen(false);
    setForm({ ...form, title: "", description: "", attachmentName: "" });
  };

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard label="Total Assignments" value={metrics.total} />
        <StatCard label="Pending" value={metrics.pending} tone="warning" />
        <StatCard label="Submitted" value={metrics.submitted} />
        <StatCard label="Reviewed" value={metrics.reviewed} tone="success" />
        <StatCard label="Overdue" value={metrics.overdue} tone="danger" />
      </div>

      <Card>
        <CardHeader
          title="Homework & Assignments"
          subtitle={
            mode === "readonly"
              ? "Read-only assignment list and deadlines"
              : "Assign work, review student submissions, and provide marks & feedback"
          }
          action={
            mode === "teacher" || mode === "admin" ? (
              <Button size="sm" onClick={() => setCreateOpen(true)}>
                <Plus className="h-4 w-4" />
                Create Assignment
              </Button>
            ) : null
          }
        />
        <div className="divide-y divide-slate-100">
          {visibleAssignments.length === 0 ? (
            <p className="px-5 py-10 text-center text-xs text-slate-500">No assignments available.</p>
          ) : (
            visibleAssignments.map((asg) => {
              const mySub = scopedStudentId
                ? asg.submissions.find((s) => s.studentId === scopedStudentId)
                : null;

              return (
                <div
                  key={asg.id}
                  className="flex flex-col justify-between gap-3 px-5 py-4 sm:flex-row sm:items-center"
                >
                  <div className="space-y-1 text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="navy">{getClassLabel(asg.classSectionId)}</Badge>
                      <Badge variant="neutral">{getSubjectName(asg.subjectId)}</Badge>
                      {asg.status === "cancelled" ? <Badge variant="danger">Cancelled</Badge> : null}
                      {mySub ? (
                        <Badge
                          variant={
                            mySub.status === "reviewed"
                              ? "success"
                              : mySub.status === "overdue"
                              ? "danger"
                              : "warning"
                          }
                        >
                          {mySub.status}
                        </Badge>
                      ) : null}
                    </div>
                    <p className="text-sm font-semibold text-slate-900">{asg.title}</p>
                    <p className="text-slate-600">{asg.description}</p>
                    <p className="text-[11px] text-slate-400">
                      Assigned {asg.assignedDate} · Due {asg.dueDate} · Max {asg.maxMarks} marks
                      {asg.attachmentName ? ` · File: ${asg.attachmentName}` : ""}
                    </p>
                  </div>

                  {mode === "teacher" || mode === "admin" ? (
                    <div className="flex shrink-0 gap-2">
                      <Button variant="outline" size="sm" onClick={() => setReviewAsg(asg)}>
                        Review ({asg.submissions.length})
                      </Button>
                      {asg.status === "active" ? (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-rose-600 hover:bg-rose-50"
                          onClick={() => cancelAssignment(asg.id)}
                        >
                          Cancel
                        </Button>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              );
            })
          )}
        </div>
      </Card>

      {/* Create Assignment Modal */}
      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Create Assignment" size="md">
        <form onSubmit={handleCreate} className="space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-medium text-slate-700">Class</label>
              <select value={form.classSectionId} onChange={(e) => setForm({ ...form, classSectionId: e.target.value })} className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5">
                {classSections.filter((c) => c.academicYearId === activeYear.id).map((c) => (
                  <option key={c.id} value={c.id}>{c.grade}-{c.section}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="font-medium text-slate-700">Subject</label>
              <select value={form.subjectId} onChange={(e) => setForm({ ...form, subjectId: e.target.value })} className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5">
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="font-medium text-slate-700">Title *</label>
            <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3" />
          </div>
          <div>
            <label className="font-medium text-slate-700">Description *</label>
            <textarea required rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="font-medium text-slate-700">Due Date</label>
              <input type="date" required value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-2.5" />
            </div>
            <div>
              <label className="font-medium text-slate-700">Max Marks</label>
              <input type="number" value={form.maxMarks} onChange={(e) => setForm({ ...form, maxMarks: e.target.value })} className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3" />
            </div>
            <div>
              <label className="font-medium text-slate-700">Attachment Name</label>
              <input placeholder="worksheet.pdf" value={form.attachmentName} onChange={(e) => setForm({ ...form, attachmentName: e.target.value })} className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3" />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" size="sm" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button type="submit" size="sm">Publish Assignment</Button>
          </div>
        </form>
      </Modal>

      {/* Review Submissions Modal */}
      <Modal
        open={Boolean(reviewAsg)}
        onClose={() => setReviewAsg(null)}
        title={reviewAsg ? `Submissions — ${reviewAsg.title}` : "Review"}
        subtitle={reviewAsg ? `Max marks: ${reviewAsg.maxMarks}` : undefined}
        size="lg"
      >
        {reviewAsg ? (
          <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
            {reviewAsg.submissions.map((sub) => {
              const stu = students.find((s) => s.id === sub.studentId);
              const key = `${reviewAsg.id}-${sub.studentId}`;
              return (
                <div key={key} className="space-y-2 px-4 py-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-900">
                      {stu?.fullName ?? sub.studentId}
                    </span>
                    <Badge
                      variant={
                        sub.status === "reviewed" ? "success" : sub.status === "overdue" ? "danger" : "warning"
                      }
                    >
                      {sub.status}
                    </Badge>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="number"
                      min={0}
                      max={reviewAsg.maxMarks}
                      placeholder={sub.marks !== undefined ? String(sub.marks) : "Marks"}
                      value={marksDraft[key] ?? (sub.marks !== undefined ? String(sub.marks) : "")}
                      onChange={(e) => setMarksDraft((p) => ({ ...p, [key]: e.target.value }))}
                      className="h-8 w-20 rounded border border-slate-300 px-2"
                    />
                    <input
                      placeholder="Feedback / comment"
                      value={feedbackDraft[key] ?? sub.feedback ?? ""}
                      onChange={(e) => setFeedbackDraft((p) => ({ ...p, [key]: e.target.value }))}
                      className="h-8 flex-1 rounded border border-slate-300 px-2.5"
                    />
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        reviewSubmission(
                          reviewAsg.id,
                          sub.studentId,
                          Number(marksDraft[key] ?? sub.marks ?? 0),
                          feedbackDraft[key] ?? sub.feedback ?? ""
                        )
                      }
                    >
                      Save Review
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
