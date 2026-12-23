"use client";

import React, { useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { useAcademic } from "@/context/academic-context";
import { useAuth } from "@/context/auth-context";
import type { LessonPlan } from "@/types/academic";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Modal } from "@/components/ui/modal";
import { ProgressBar } from "@/components/ui/progress-bar";

export function LessonPlansView({ mode = "admin" }: { mode?: "admin" | "teacher" }) {
  const { currentUser } = useAuth();
  const {
    lessonPlans,
    classSections,
    subjects,
    activeYear,
    getClassLabel,
    getSubjectName,
    getTeacherName,
    saveLessonPlan,
    setLessonPlanStatus,
  } = useAcademic();

  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    classSectionId: "cls-26-8a",
    subjectId: "sub-math-8",
    syllabusUnit: "",
    topic: "",
    objectives: "",
    resources: "",
    plannedDate: "2027-01-10",
  });

  const visiblePlans = useMemo(() => {
    if (mode === "teacher" && currentUser) {
      return lessonPlans.filter((p) => p.teacherId === currentUser.id);
    }
    return lessonPlans;
  }, [lessonPlans, mode, currentUser]);

  const completedCount = visiblePlans.filter((p) => p.status === "completed").length;
  const coveragePct = visiblePlans.length > 0 ? Math.round((completedCount / visiblePlans.length) * 100) : 0;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    saveLessonPlan({
      academicYearId: activeYear.id,
      classSectionId: form.classSectionId,
      subjectId: form.subjectId,
      teacherId: currentUser.id,
      syllabusUnit: form.syllabusUnit,
      topic: form.topic,
      objectives: form.objectives,
      resources: form.resources,
      plannedDate: form.plannedDate,
      status: "planned",
    });
    setOpen(false);
    setForm({ ...form, syllabusUnit: "", topic: "", objectives: "", resources: "" });
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardBody className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-800">
                {mode === "teacher" ? "My Syllabus Coverage" : "School-wide Syllabus Coverage"}
              </span>
              <span className="font-semibold text-slate-900 tabular-nums">
                {completedCount} / {visiblePlans.length} topics ({coveragePct}%)
              </span>
            </div>
            <ProgressBar value={coveragePct} className="mt-2" barClassName="bg-[#0d9488]" />
          </div>
          {mode === "teacher" ? (
            <Button size="sm" onClick={() => setOpen(true)}>
              <Plus className="h-4 w-4" />
              New Lesson Plan
            </Button>
          ) : null}
        </CardBody>
      </Card>

      <Card>
        <CardHeader
          title="Lesson Plans & Syllabus Tracking"
          subtitle="Teachers manage only their assigned classes; Principal monitors school-wide coverage"
        />
        <div className="divide-y divide-slate-100">
          {visiblePlans.length === 0 ? (
            <p className="px-5 py-10 text-center text-xs text-slate-500">No lesson plans recorded yet.</p>
          ) : (
            visiblePlans.map((lp) => (
              <div key={lp.id} className="flex flex-col justify-between gap-3 px-5 py-4 sm:flex-row sm:items-center">
                <div className="space-y-1 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="navy">{getClassLabel(lp.classSectionId)}</Badge>
                    <Badge variant="neutral">{getSubjectName(lp.subjectId)}</Badge>
                    <span className="text-[11px] text-slate-500">{lp.syllabusUnit}</span>
                  </div>
                  <p className="text-sm font-semibold text-slate-900">{lp.topic}</p>
                  <p className="text-slate-600">{lp.objectives}</p>
                  <p className="text-[11px] text-slate-400">
                    Planned: {lp.plannedDate} · Teacher: {getTeacherName(lp.teacherId)} · Resources: {lp.resources || "—"}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  {mode === "teacher" ? (
                    <select
                      aria-label={`Status for ${lp.topic}`}
                      value={lp.status}
                      onChange={(e) => setLessonPlanStatus(lp.id, e.target.value as LessonPlan["status"])}
                      className="h-8 rounded-md border border-slate-300 bg-white px-2 text-xs"
                    >
                      <option value="planned">Planned</option>
                      <option value="in_progress">In Progress</option>
                      <option value="completed">Completed</option>
                    </select>
                  ) : (
                    <Badge
                      variant={
                        lp.status === "completed" ? "success" : lp.status === "in_progress" ? "info" : "neutral"
                      }
                    >
                      {lp.status.replace("_", " ")}
                    </Badge>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </Card>

      <Modal open={open} onClose={() => setOpen(false)} title="Create Lesson Plan" size="md">
        <form onSubmit={handleSave} className="space-y-3 text-xs">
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
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-medium text-slate-700">Syllabus Unit *</label>
              <input required placeholder="Unit 4 · Geometry" value={form.syllabusUnit} onChange={(e) => setForm({ ...form, syllabusUnit: e.target.value })} className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3" />
            </div>
            <div>
              <label className="font-medium text-slate-700">Planned Date *</label>
              <input type="date" required value={form.plannedDate} onChange={(e) => setForm({ ...form, plannedDate: e.target.value })} className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3" />
            </div>
          </div>
          <div>
            <label className="font-medium text-slate-700">Lesson Topic *</label>
            <input required value={form.topic} onChange={(e) => setForm({ ...form, topic: e.target.value })} className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3" />
          </div>
          <div>
            <label className="font-medium text-slate-700">Learning Objectives *</label>
            <textarea required rows={2} value={form.objectives} onChange={(e) => setForm({ ...form, objectives: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" />
          </div>
          <div>
            <label className="font-medium text-slate-700">Teaching Resources</label>
            <input value={form.resources} onChange={(e) => setForm({ ...form, resources: e.target.value })} className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" size="sm" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" size="sm">Save Plan</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
