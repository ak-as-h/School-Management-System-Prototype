"use client";

import React, { useMemo, useState } from "react";
import { CheckCircle2, Plus, Printer, ShieldAlert } from "lucide-react";
import { computeGrade, useAcademic } from "@/context/academic-context";
import { cn } from "@/lib/utils";
import type { ExaminationRecord } from "@/types/academic";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Modal } from "@/components/ui/modal";

export function ExaminationsView({
  mode = "admin",
  scopedStudentId,
  initialTab = "timetable",
}: {
  mode?: "admin" | "teacher" | "readonly";
  scopedStudentId?: string;
  initialTab?: "timetable" | "marks" | "results";
}) {
  const {
    examinations,
    activeYear,
    students,
    classSections,
    subjects,
    getClassLabel,
    getSubjectName,
    createExamination,
    saveMarkEntry,
    updateExamResultStatus,
  } = useAcademic();

  const [selectedExamId, setSelectedExamId] = useState(examinations[0]?.id ?? "");
  const [tab, setTab] = useState<"timetable" | "marks" | "results">(initialTab);
  const [createOpen, setCreateOpen] = useState(false);
  const [marksDraft, setMarksDraft] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<string | null>(null);
  const [newExam, setNewExam] = useState({
    name: "",
    examType: "Unit Test" as ExaminationRecord["examType"],
    startDate: "2027-02-15",
    endDate: "2027-02-20",
  });

  const exam = examinations.find((e) => e.id === selectedExamId) ?? examinations[0];

  const visibleSchedules = useMemo(() => {
    if (!exam) return [];
    if (mode === "readonly" && scopedStudentId) {
      const stu = students.find((s) => s.id === scopedStudentId);
      return stu ? exam.schedules.filter((s) => s.classSectionId === stu.classSectionId) : [];
    }
    return exam.schedules;
  }, [exam, mode, scopedStudentId, students]);

  const resultRows = useMemo(() => {
    if (!exam) return [];
    // External users (Parents & Students) strictly see PUBLISHED results only!
    if (mode === "readonly" && exam.resultStatus !== "published") return [];

    const filteredStudents = scopedStudentId
      ? students.filter((s) => s.id === scopedStudentId)
      : students.filter((s) => exam.marks.some((m) => m.studentId === s.id));

    return filteredStudents.map((stu) => {
      const entries = exam.marks.filter((m) => m.studentId === stu.id);
      const totalObtained = entries.reduce((sum, e) => sum + e.obtainedMarks, 0);
      const maxTotal = entries.reduce((sum, e) => {
        const sc = exam.schedules.find(
          (s) => s.classSectionId === e.classSectionId && s.subjectId === e.subjectId
        );
        return sum + (sc?.maxMarks ?? 50);
      }, 0);
      const pct = maxTotal > 0 ? Math.round((totalObtained / maxTotal) * 1000) / 10 : 0;
      const { grade, pass } = computeGrade(pct);
      return { stu, entries, totalObtained, maxTotal, pct, grade, pass };
    });
  }, [exam, mode, scopedStudentId, students]);

  if (!exam) {
    return <p className="py-10 text-center text-xs text-slate-500">No examinations configured yet.</p>;
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={exam.id}
            onChange={(e) => { setSelectedExamId(e.target.value); setNotice(null); }}
            className="h-9 rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium"
          >
            {examinations.map((ex) => (
              <option key={ex.id} value={ex.id}>
                {ex.name} ({ex.examType}) — {ex.resultStatus}
              </option>
            ))}
          </select>
          <Badge
            variant={
              exam.resultStatus === "published"
                ? "success"
                : exam.resultStatus === "approved"
                ? "info"
                : exam.resultStatus === "submitted"
                ? "warning"
                : "neutral"
            }
          >
            {exam.resultStatus}
          </Badge>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={() => window.print()}>
            <Printer className="h-3.5 w-3.5" />
            Print
          </Button>
          {mode === "admin" ? (
            <Button size="sm" onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4" />
              New Exam
            </Button>
          ) : null}
        </div>
      </div>

      {notice ? (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-medium text-emerald-800">
          {notice}
        </div>
      ) : null}

      {/* Tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-slate-200 pb-2.5">
        <button type="button" onClick={() => setTab("timetable")} className={cn("rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer", tab === "timetable" ? "bg-[#0f2942] text-white" : "bg-white border border-slate-200 text-slate-600")}>
          Examination Timetable
        </button>
        {mode !== "readonly" ? (
          <button type="button" onClick={() => setTab("marks")} className={cn("rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer", tab === "marks" ? "bg-[#0f2942] text-white" : "bg-white border border-slate-200 text-slate-600")}>
            Marks Entry
          </button>
        ) : null}
        <button type="button" onClick={() => setTab("results")} className={cn("rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer", tab === "results" ? "bg-[#0f2942] text-white" : "bg-white border border-slate-200 text-slate-600")}>
          Results Summary
        </button>
      </div>

      {/* Timetable */}
      {tab === "timetable" ? (
        <Card>
          <CardHeader
            title={`${exam.name} — Schedule`}
            subtitle={`${exam.startDate} to ${exam.endDate} · Print-friendly layout`}
          />
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3">Class</th>
                  <th className="px-5 py-3">Subject</th>
                  <th className="px-5 py-3">Date & Time</th>
                  <th className="px-5 py-3">Duration</th>
                  <th className="px-5 py-3">Room</th>
                  <th className="px-5 py-3 text-right">Max / Pass</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibleSchedules.map((sc) => (
                  <tr key={sc.id}>
                    <td className="px-5 py-3 font-medium text-slate-900">{getClassLabel(sc.classSectionId)}</td>
                    <td className="px-5 py-3 text-slate-700">{getSubjectName(sc.subjectId)}</td>
                    <td className="px-5 py-3 text-slate-600">{sc.examDate} · {sc.startTime}</td>
                    <td className="px-5 py-3 text-slate-600">{sc.durationMinutes} min</td>
                    <td className="px-5 py-3 text-slate-600">{sc.room}</td>
                    <td className="px-5 py-3 text-right tabular-nums text-slate-700">
                      {sc.maxMarks} / {sc.passingMarks}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      ) : null}

      {/* Marks Entry */}
      {tab === "marks" && mode !== "readonly" ? (
        <Card>
          <CardHeader
            title={`Marks Entry — ${exam.name}`}
            subtitle="Teachers save drafts or submit for review. Only the Principal can approve and publish results."
            action={
              mode === "admin" && exam.resultStatus !== "published" ? (
                <div className="flex gap-2">
                  {exam.resultStatus === "submitted" ? (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        const res = updateExamResultStatus(exam.id, "approved");
                        setNotice(res.ok ? "Results approved — ready for final publication." : res.error ?? "Error");
                      }}
                    >
                      Approve Results
                    </Button>
                  ) : null}
                  <Button
                    size="sm"
                    onClick={() => {
                      const res = updateExamResultStatus(exam.id, "published");
                      setNotice(res.ok ? "Results published to Parent & Student portals." : res.error ?? "Error");
                    }}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Publish Results
                  </Button>
                </div>
              ) : null
            }
          />
          <CardBody className="space-y-4">
            <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                Governance rule: AI agents cannot modify marks or automatically publish examination results. Human Principal approval is strictly required.
              </span>
            </div>

            {exam.schedules.slice(0, 3).map((sc) => {
              const clsStudents = students.filter((s) => s.classSectionId === sc.classSectionId && s.status === "active");
              return (
                <div key={sc.id} className="overflow-hidden rounded-lg border border-slate-200">
                  <div className="bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-800">
                    {getClassLabel(sc.classSectionId)} · {getSubjectName(sc.subjectId)} (Max {sc.maxMarks})
                  </div>
                  <div className="divide-y divide-slate-100">
                    {clsStudents.map((stu) => {
                      const existing = exam.marks.find(
                        (m) => m.studentId === stu.id && m.subjectId === sc.subjectId
                      );
                      const key = `${exam.id}-${stu.id}-${sc.subjectId}`;
                      return (
                        <div key={key} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-xs">
                          <span className="font-medium text-slate-900">{stu.fullName} (Roll {stu.rollNumber})</span>
                          <div className="flex items-center gap-2">
                            <input
                              type="number"
                              min={0}
                              max={sc.maxMarks}
                              disabled={exam.resultStatus === "published"}
                              value={marksDraft[key] ?? (existing ? String(existing.obtainedMarks) : "")}
                              onChange={(e) => setMarksDraft((p) => ({ ...p, [key]: e.target.value }))}
                              placeholder="Marks"
                              className="h-8 w-20 rounded border border-slate-300 px-2 tabular-nums disabled:bg-slate-100"
                            />
                            {existing ? <Badge variant="neutral">{existing.status}</Badge> : null}
                            {exam.resultStatus !== "published" ? (
                              <>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => {
                                    const res = saveMarkEntry(
                                      exam.id,
                                      stu.id,
                                      sc.subjectId,
                                      sc.classSectionId,
                                      Number(marksDraft[key] ?? existing?.obtainedMarks ?? 0),
                                      false
                                    );
                                    setNotice(res.ok ? `Draft saved for ${stu.fullName}.` : res.error ?? "Error");
                                  }}
                                >
                                  Draft
                                </Button>
                                <Button
                                  size="sm"
                                  onClick={() => {
                                    const res = saveMarkEntry(
                                      exam.id,
                                      stu.id,
                                      sc.subjectId,
                                      sc.classSectionId,
                                      Number(marksDraft[key] ?? existing?.obtainedMarks ?? 0),
                                      true
                                    );
                                    setNotice(res.ok ? `Submitted marks for Principal review.` : res.error ?? "Error");
                                  }}
                                >
                                  Submit
                                </Button>
                              </>
                            ) : null}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </CardBody>
        </Card>
      ) : null}

      {/* Results View */}
      {tab === "results" ? (
        <Card>
          <CardHeader
            title={`Results — ${exam.name}`}
            subtitle={
              mode === "readonly" && exam.resultStatus !== "published"
                ? "Results are awaiting Principal approval and publication."
                : "Total marks, percentage, grade, and pass/fail status"
            }
          />
          <div className="overflow-x-auto">
            {resultRows.length === 0 ? (
              <p className="px-5 py-10 text-center text-xs text-slate-500">
                No published results available for this selection yet.
              </p>
            ) : (
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Student</th>
                    <th className="px-5 py-3">Class</th>
                    <th className="px-5 py-3">Subject-wise</th>
                    <th className="px-5 py-3 text-right">Total</th>
                    <th className="px-5 py-3 text-right">%</th>
                    <th className="px-5 py-3 text-right">Grade</th>
                    <th className="px-5 py-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {resultRows.map((row) => (
                    <tr key={row.stu.id}>
                      <td className="px-5 py-3 font-semibold text-slate-900">{row.stu.fullName}</td>
                      <td className="px-5 py-3 text-slate-600">{getClassLabel(row.stu.classSectionId)}</td>
                      <td className="px-5 py-3 text-slate-600">
                        {row.entries.map((e) => `${getSubjectName(e.subjectId)}: ${e.obtainedMarks}`).join(" · ")}
                      </td>
                      <td className="px-5 py-3 text-right font-medium tabular-nums">
                        {row.totalObtained} / {row.maxTotal}
                      </td>
                      <td className="px-5 py-3 text-right font-semibold tabular-nums">{row.pct}%</td>
                      <td className="px-5 py-3 text-right">
                        <Badge variant="navy">{row.grade}</Badge>
                      </td>
                      <td className="px-5 py-3 text-right">
                        <Badge variant={row.pass ? "success" : "danger"}>
                          {row.pass ? "Pass" : "Fail"}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </Card>
      ) : null}

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Create Examination" size="sm">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createExamination({
              name: newExam.name,
              examType: newExam.examType,
              academicYearId: activeYear.id,
              termId: activeYear.terms[0]?.id ?? "",
              startDate: newExam.startDate,
              endDate: newExam.endDate,
              schedules: [
                {
                  id: `es-${Date.now()}`,
                  classSectionId: classSections[0]?.id ?? "cls-26-8a",
                  subjectId: subjects[0]?.id ?? "sub-math-8",
                  examDate: newExam.startDate,
                  startTime: "09:00",
                  durationMinutes: 90,
                  room: "Hall A",
                  maxMarks: 50,
                  passingMarks: 18,
                },
              ],
            });
            setCreateOpen(false);
          }}
          className="space-y-3 text-xs"
        >
          <div>
            <label className="font-medium text-slate-700">Examination Name *</label>
            <input required placeholder="Final Term Exam" value={newExam.name} onChange={(e) => setNewExam({ ...newExam, name: e.target.value })} className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3" />
          </div>
          <div>
            <label className="font-medium text-slate-700">Type</label>
            <select value={newExam.examType} onChange={(e) => setNewExam({ ...newExam, examType: e.target.value as ExaminationRecord["examType"] })} className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5">
              <option value="Unit Test">Unit Test</option>
              <option value="Mid-Term">Mid-Term</option>
              <option value="Final">Final</option>
              <option value="Practical">Practical</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-medium text-slate-700">Start Date</label>
              <input type="date" value={newExam.startDate} onChange={(e) => setNewExam({ ...newExam, startDate: e.target.value })} className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-2.5" />
            </div>
            <div>
              <label className="font-medium text-slate-700">End Date</label>
              <input type="date" value={newExam.endDate} onChange={(e) => setNewExam({ ...newExam, endDate: e.target.value })} className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-2.5" />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" size="sm" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button type="submit" size="sm">Create Exam</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
