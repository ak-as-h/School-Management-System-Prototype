"use client";

import React, { useState } from "react";
import { RotateCcw } from "lucide-react";
import { useAcademic } from "@/context/academic-context";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { ClassesSectionsView } from "./classes-sections-view";
import { SubjectsView } from "./subjects-view";
import { AcademicYearsView } from "./academic-years-view";
import { TimetableView } from "./timetable-view";
import { LessonPlansView } from "./lesson-plans-view";
import { HomeworkView } from "./homework-view";
import { ExaminationsView } from "./examinations-view";

type HubTab =
  | "classes"
  | "subjects"
  | "years"
  | "timetable"
  | "lessons"
  | "homework"
  | "exams";

const TABS: { id: HubTab; label: string }[] = [
  { id: "classes", label: "Classes & Sections" },
  { id: "subjects", label: "Subjects" },
  { id: "years", label: "Academic Years & Terms" },
  { id: "timetable", label: "Timetable" },
  { id: "lessons", label: "Lesson Plans & Syllabus" },
  { id: "homework", label: "Homework" },
  { id: "exams", label: "Examinations & Results" },
];

export function AcademicsHub() {
  const { resetAcademicData, activeYear } = useAcademic();
  const [tab, setTab] = useState<HubTab>("classes");

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-medium text-slate-500">
            Active Academic Year: {activeYear.label} · Complete School Academic Governance
          </p>
          <h1 className="mt-0.5 text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">
            Academics Management
          </h1>
        </div>
        <Button variant="outline" size="sm" onClick={resetAcademicData}>
          <RotateCcw className="h-3.5 w-3.5" />
          Reset Preview Data
        </Button>
      </div>

      <div className="flex gap-1.5 overflow-x-auto border-b border-slate-200 pb-2.5">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={cn(
              "shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
              tab === t.id
                ? "bg-[#0f2942] text-white"
                : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "classes" ? <ClassesSectionsView /> : null}
      {tab === "subjects" ? <SubjectsView /> : null}
      {tab === "years" ? <AcademicYearsView /> : null}
      {tab === "timetable" ? <TimetableView mode="admin" /> : null}
      {tab === "lessons" ? <LessonPlansView mode="admin" /> : null}
      {tab === "homework" ? <HomeworkView mode="admin" /> : null}
      {tab === "exams" ? <ExaminationsView mode="admin" /> : null}
    </div>
  );
}
