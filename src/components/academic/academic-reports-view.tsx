"use client";

import React, { useMemo, useState } from "react";
import { Download, Printer } from "lucide-react";
import { computeGrade, useAcademic } from "@/context/academic-context";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { MiniBarChart, ProgressBar } from "@/components/ui/progress-bar";

export function AcademicReportsView({ mode = "admin" }: { mode?: "admin" | "teacher" }) {
  const {
    academicYears,
    activeYear,
    classSections,
    subjects,
    students,
    lessonPlans,
    examinations,
    getClassLabel,
    getSubjectName,
    getTeacherName,
  } = useAcademic();

  const [yearId, setYearId] = useState(activeYear.id);
  const [classFilter, setClassFilter] = useState("all");
  const [examFilter, setExamFilter] = useState(examinations[0]?.id ?? "");

  const selectedExam = examinations.find((e) => e.id === examFilter);

  const classStrength = useMemo(() => {
    return classSections
      .filter((c) => c.academicYearId === yearId && (classFilter === "all" || c.id === classFilter))
      .map((c) => ({
        label: `${c.grade.replace("Grade ", "G")}-${c.section}`,
        value: students.filter((s) => s.classSectionId === c.id && s.status !== "transferred").length,
      }));
  }, [classSections, students, yearId, classFilter]);

  const subjectPerformance = useMemo(() => {
    if (!selectedExam) return [];
    const grouped: Record<string, number[]> = {};
    for (const m of selectedExam.marks) {
      if (classFilter !== "all" && m.classSectionId !== classFilter) continue;
      if (!grouped[m.subjectId]) grouped[m.subjectId] = [];
      grouped[m.subjectId].push(m.obtainedMarks);
    }
    return Object.entries(grouped).map(([subId, scores]) => {
      const avg = Math.round((scores.reduce((a, b) => a + b, 0) / scores.length / 50) * 100);
      return { subject: getSubjectName(subId), avg };
    });
  }, [selectedExam, classFilter, getSubjectName]);

  const gradeDistribution = useMemo(() => {
    const counts: Record<string, number> = { "A+": 0, A: 0, "B+": 0, B: 0, C: 0, D: 0, F: 0 };
    if (!selectedExam) return counts;
    for (const m of selectedExam.marks) {
      if (classFilter !== "all" && m.classSectionId !== classFilter) continue;
      const pct = (m.obtainedMarks / 50) * 100;
      counts[computeGrade(pct).grade]++;
    }
    return counts;
  }, [selectedExam, classFilter]);

  const syllabusCompleted = lessonPlans.filter((l) => l.status === "completed").length;
  const syllabusPct = lessonPlans.length > 0 ? Math.round((syllabusCompleted / lessonPlans.length) * 100) : 0;

  const exportCsv = () => {
    const rows = [
      ["Class", "Students"],
      ...classStrength.map((c) => [c.label, String(c.value)]),
    ];
    const csv = rows.map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `academic-report-${yearId}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-medium text-slate-500">
            {mode === "teacher" ? "Academic Reports · Class & Subject Scope" : "School-wide Academic Reports & Export"}
          </p>
          <h1 className="mt-0.5 text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">
            Academic Reports
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={exportCsv}>
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </Button>
          <Button variant="outline" size="sm" onClick={() => window.print()}>
            <Printer className="h-3.5 w-3.5" />
            Print Report
          </Button>
        </div>
      </div>

      {/* Filters */}
      <Card>
        <CardBody className="flex flex-wrap gap-3 py-3">
          <select value={yearId} onChange={(e) => setYearId(e.target.value)} className="h-9 rounded-lg border border-slate-300 bg-white px-3 text-xs">
            {academicYears.map((y) => <option key={y.id} value={y.id}>Year: {y.label}</option>)}
          </select>
          <select value={classFilter} onChange={(e) => setClassFilter(e.target.value)} className="h-9 rounded-lg border border-slate-300 bg-white px-3 text-xs">
            <option value="all">All Classes & Sections</option>
            {classSections.filter((c) => c.academicYearId === yearId).map((c) => (
              <option key={c.id} value={c.id}>{c.grade}-{c.section}</option>
            ))}
          </select>
          <select value={examFilter} onChange={(e) => setExamFilter(e.target.value)} className="h-9 rounded-lg border border-slate-300 bg-white px-3 text-xs">
            {examinations.map((ex) => (
              <option key={ex.id} value={ex.id}>Exam: {ex.name}</option>
            ))}
          </select>
        </CardBody>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Class-wise Student Strength" subtitle="Active enrolled preview counts" />
          <CardBody>
            <MiniBarChart
              data={classStrength}
              unit=""
              maxOverride={Math.max(...classStrength.map((c) => c.value), 5)}
              barColorClass="bg-[#0f2942]"
            />
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Subject-wise Performance" subtitle={selectedExam?.name ?? "No exam selected"} />
          <CardBody className="space-y-3">
            {subjectPerformance.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-500">No marks recorded for selected filters.</p>
            ) : (
              subjectPerformance.map((sp) => (
                <div key={sp.subject} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-medium text-slate-700">{sp.subject}</span>
                    <span className="font-semibold text-slate-900 tabular-nums">{sp.avg}%</span>
                  </div>
                  <ProgressBar value={sp.avg} barClassName="bg-[#0d9488]" />
                </div>
              ))
            )}
          </CardBody>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader title="Grade Distribution" subtitle={selectedExam?.name ?? ""} />
          <CardBody className="grid grid-cols-4 gap-2 text-center text-xs">
            {Object.entries(gradeDistribution).map(([grade, count]) => (
              <div key={grade} className="rounded-lg border border-slate-200 bg-slate-50 p-2.5">
                <p className="font-semibold text-slate-900">{grade}</p>
                <p className="mt-1 text-base font-semibold text-[#0f2942] tabular-nums">{count}</p>
              </div>
            ))}
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Syllabus Completion Status" subtitle="Across active lesson plans" />
          <CardBody className="space-y-3 text-xs">
            <div className="flex items-baseline justify-between">
              <span className="text-slate-600">Completed Topics</span>
              <span className="text-lg font-semibold text-emerald-700 tabular-nums">{syllabusPct}%</span>
            </div>
            <ProgressBar value={syllabusPct} barClassName="bg-emerald-600" />
            <p className="text-[11px] text-slate-500">
              {syllabusCompleted} of {lessonPlans.length} logged topics marked completed.
            </p>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Teacher Subject Allocation" subtitle="Active assignments" />
          <div className="divide-y divide-slate-100 text-xs">
            {subjects.slice(0, 5).map((sub) => (
              <div key={sub.id} className="px-5 py-2.5">
                <p className="font-semibold text-slate-900">{sub.name}</p>
                <p className="text-[11px] text-slate-500">
                  {Object.entries(sub.teacherAssignments)
                    .map(([cid, tid]) => `${getClassLabel(cid)}: ${getTeacherName(tid)}`)
                    .join(" · ") || "Unassigned"}
                </p>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
