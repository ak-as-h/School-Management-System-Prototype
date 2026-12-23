"use client";

import React, { useState } from "react";
import { useAuth } from "@/context/auth-context";
import { cn } from "@/lib/utils";
import { ClassesSectionsView } from "./classes-sections-view";
import { SubjectsView } from "./subjects-view";
import { TimetableView } from "./timetable-view";
import { LessonPlansView } from "./lesson-plans-view";

type TeacherTab = "classes" | "subjects" | "timetable" | "lessons";

export function TeacherClassesHub() {
  const { currentUser } = useAuth();
  const [tab, setTab] = useState<TeacherTab>("classes");
  if (!currentUser) return null;

  const tabs: { id: TeacherTab; label: string }[] = [
    { id: "classes", label: "Assigned Classes" },
    { id: "subjects", label: "My Subjects" },
    { id: "timetable", label: "My Timetable" },
    { id: "lessons", label: "Lesson Plans & Syllabus" },
  ];

  return (
    <div className="space-y-5">
      <div>
        <p className="text-xs font-medium text-slate-500">
          Faculty Academics · Scoped to Assigned Classes & Subjects Only
        </p>
        <h1 className="mt-0.5 text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">
          My Classes & Teaching Workspace
        </h1>
      </div>

      <div className="flex gap-1.5 overflow-x-auto border-b border-slate-200 pb-2.5">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={cn(
              "shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer",
              tab === t.id
                ? "bg-[#0f2942] text-white"
                : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "classes" ? <ClassesSectionsView readOnly teacherOnlyId={currentUser.id} /> : null}
      {tab === "subjects" ? <SubjectsView readOnly teacherOnlyId={currentUser.id} /> : null}
      {tab === "timetable" ? <TimetableView mode="teacher" fixedTeacherId={currentUser.id} /> : null}
      {tab === "lessons" ? <LessonPlansView mode="teacher" /> : null}
    </div>
  );
}
