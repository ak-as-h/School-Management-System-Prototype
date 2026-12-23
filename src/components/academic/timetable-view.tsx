"use client";

import React, { useMemo, useState } from "react";
import { AlertTriangle, Plus, Trash2 } from "lucide-react";
import { useAcademic } from "@/context/academic-context";
import { useAuth } from "@/context/auth-context";
import { cn } from "@/lib/utils";
import type { WeekDay } from "@/types/academic";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Modal } from "@/components/ui/modal";

export function TimetableView({
  mode = "admin",
  fixedClassSectionId,
  fixedTeacherId,
}: {
  mode?: "admin" | "teacher" | "student";
  fixedClassSectionId?: string;
  fixedTeacherId?: string;
}) {
  const { users } = useAuth();
  const {
    activeYear,
    classSections,
    subjects,
    workingDays,
    periodTimings,
    timetableSlots,
    getClassLabel,
    getSubjectName,
    getTeacherName,
    addTimetableSlot,
    deleteTimetableSlot,
  } = useAcademic();

  const teachers = useMemo(() => users.filter((u) => u.role === "teacher"), [users]);
  const activeClasses = useMemo(
    () => classSections.filter((c) => c.academicYearId === activeYear.id),
    [classSections, activeYear.id]
  );

  const [viewBy, setViewBy] = useState<"class" | "teacher">(fixedTeacherId ? "teacher" : "class");
  const [rangeView, setRangeView] = useState<"weekly" | "daily">("weekly");
  const [selectedDay, setSelectedDay] = useState<WeekDay>("Monday");
  const [selectedClassId, setSelectedClassId] = useState(
    fixedClassSectionId ?? activeClasses[0]?.id ?? "cls-26-8a"
  );
  const [selectedTeacherId, setSelectedTeacherId] = useState(
    fixedTeacherId ?? teachers[0]?.id ?? "usr-teacher-01"
  );

  const [modalOpen, setModalOpen] = useState(false);
  const [slotForm, setSlotForm] = useState({
    classSectionId: activeClasses[0]?.id ?? "cls-26-8a",
    day: "Monday" as WeekDay,
    periodIndex: 1,
    subjectId: subjects[0]?.id ?? "sub-math-8",
    teacherId: "usr-teacher-01",
    room: "Room 204",
  });
  const [conflictError, setConflictError] = useState<string | null>(null);

  const visibleDays = rangeView === "daily" ? [selectedDay] : workingDays;
  const teachingPeriods = periodTimings.filter((p) => !p.isBreak);

  const resolveSlot = (day: WeekDay, periodIndex: number) => {
    return timetableSlots.find((t) => {
      if (t.academicYearId !== activeYear.id || t.day !== day || t.periodIndex !== periodIndex) {
        return false;
      }
      if (viewBy === "class") {
        return t.classSectionId === (fixedClassSectionId ?? selectedClassId);
      }
      return t.teacherId === (fixedTeacherId ?? selectedTeacherId);
    });
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    setConflictError(null);
    const res = addTimetableSlot({
      academicYearId: activeYear.id,
      classSectionId: slotForm.classSectionId,
      day: slotForm.day,
      periodIndex: Number(slotForm.periodIndex),
      subjectId: slotForm.subjectId,
      teacherId: slotForm.teacherId,
      room: slotForm.room,
    });
    if (!res.ok) {
      setConflictError(res.error ?? "Scheduling conflict detected.");
      return;
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {mode === "admin" ? (
            <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setViewBy("class")}
                className={cn("rounded-md px-2.5 py-1 font-medium cursor-pointer", viewBy === "class" ? "bg-[#0f2942] text-white" : "text-slate-600")}
              >
                Class-wise
              </button>
              <button
                type="button"
                onClick={() => setViewBy("teacher")}
                className={cn("rounded-md px-2.5 py-1 font-medium cursor-pointer", viewBy === "teacher" ? "bg-[#0f2942] text-white" : "text-slate-600")}
              >
                Teacher-wise
              </button>
            </div>
          ) : null}

          {viewBy === "class" && !fixedClassSectionId ? (
            <select value={selectedClassId} onChange={(e) => setSelectedClassId(e.target.value)} className="h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-xs">
              {activeClasses.map((c) => (
                <option key={c.id} value={c.id}>{c.grade}-{c.section}</option>
              ))}
            </select>
          ) : null}

          {viewBy === "teacher" && !fixedTeacherId ? (
            <select value={selectedTeacherId} onChange={(e) => setSelectedTeacherId(e.target.value)} className="h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-xs">
              {teachers.map((t) => (
                <option key={t.id} value={t.id}>{t.fullName}</option>
              ))}
            </select>
          ) : null}

          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-xs">
            <button type="button" onClick={() => setRangeView("weekly")} className={cn("rounded-md px-2.5 py-1 font-medium cursor-pointer", rangeView === "weekly" ? "bg-slate-800 text-white" : "text-slate-600")}>
              Weekly
            </button>
            <button type="button" onClick={() => setRangeView("daily")} className={cn("rounded-md px-2.5 py-1 font-medium cursor-pointer", rangeView === "daily" ? "bg-slate-800 text-white" : "text-slate-600")}>
              Daily
            </button>
          </div>

          {rangeView === "daily" ? (
            <select value={selectedDay} onChange={(e) => setSelectedDay(e.target.value as WeekDay)} className="h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-xs">
              {workingDays.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
          ) : null}
        </div>

        {mode === "admin" ? (
          <Button size="sm" onClick={() => { setConflictError(null); setModalOpen(true); }}>
            <Plus className="h-4 w-4" />
            Add Period Slot
          </Button>
        ) : null}
      </div>

      <Card>
        <CardHeader
          title={`Timetable — ${viewBy === "class" ? getClassLabel(fixedClassSectionId ?? selectedClassId) : getTeacherName(fixedTeacherId ?? selectedTeacherId)}`}
          subtitle={`Academic Year ${activeYear.label} · Includes breaks and teacher/class/room conflict validation`}
        />
        <CardBody className="overflow-x-auto p-0">
          <table className="w-full min-w-[680px] text-left text-xs">
            <thead className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="w-36 px-4 py-3">Period / Time</th>
                {visibleDays.map((d) => (
                  <th key={d} className="px-4 py-3">{d}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {periodTimings.map((p) =>
                p.isBreak ? (
                  <tr key={p.label} className="bg-slate-50">
                    <td colSpan={visibleDays.length + 1} className="px-4 py-2 text-center text-[11px] font-medium text-slate-500">
                      {p.label} · {p.startTime} – {p.endTime}
                    </td>
                  </tr>
                ) : (
                  <tr key={p.index}>
                    <td className="px-4 py-3 align-top">
                      <p className="font-semibold text-slate-800">{p.label}</p>
                      <p className="text-[11px] text-slate-400 tabular-nums">
                        {p.startTime} – {p.endTime}
                      </p>
                    </td>
                    {visibleDays.map((day) => {
                      const slot = resolveSlot(day, p.index);
                      return (
                        <td key={day} className="px-3 py-2.5 align-top">
                          {slot ? (
                            <div className="group rounded-lg border border-slate-200 bg-slate-50 p-2.5">
                              <div className="flex items-start justify-between gap-1">
                                <p className="font-semibold text-slate-900">
                                  {getSubjectName(slot.subjectId)}
                                </p>
                                {mode === "admin" ? (
                                  <button
                                    type="button"
                                    aria-label="Remove slot"
                                    onClick={() => deleteTimetableSlot(slot.id)}
                                    className="text-slate-300 hover:text-rose-600 cursor-pointer"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                ) : null}
                              </div>
                              <p className="mt-0.5 text-[11px] text-slate-600">
                                {viewBy === "class" ? getTeacherName(slot.teacherId) : getClassLabel(slot.classSectionId)}
                              </p>
                              <Badge variant="neutral" className="mt-1">{slot.room}</Badge>
                            </div>
                          ) : (
                            <span className="text-[11px] text-slate-300">—</span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                )
              )}
            </tbody>
          </table>
        </CardBody>
      </Card>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Schedule Timetable Period"
        subtitle="Automatically checks for teacher, class, and classroom conflicts."
        size="sm"
      >
        <form onSubmit={handleAdd} className="space-y-3 text-xs">
          <div>
            <label className="font-medium text-slate-700">Class & Section</label>
            <select value={slotForm.classSectionId} onChange={(e) => setSlotForm({ ...slotForm, classSectionId: e.target.value })} className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5">
              {activeClasses.map((c) => <option key={c.id} value={c.id}>{c.grade}-{c.section}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-medium text-slate-700">Day</label>
              <select value={slotForm.day} onChange={(e) => setSlotForm({ ...slotForm, day: e.target.value as WeekDay })} className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5">
                {workingDays.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
            <div>
              <label className="font-medium text-slate-700">Period</label>
              <select value={slotForm.periodIndex} onChange={(e) => setSlotForm({ ...slotForm, periodIndex: Number(e.target.value) })} className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5">
                {teachingPeriods.map((p) => <option key={p.index} value={p.index}>{p.label} ({p.startTime})</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="font-medium text-slate-700">Subject</label>
            <select value={slotForm.subjectId} onChange={(e) => setSlotForm({ ...slotForm, subjectId: e.target.value })} className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5">
              {subjects.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.code})</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-medium text-slate-700">Teacher</label>
              <select value={slotForm.teacherId} onChange={(e) => setSlotForm({ ...slotForm, teacherId: e.target.value })} className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5">
                {teachers.map((t) => <option key={t.id} value={t.id}>{t.fullName}</option>)}
              </select>
            </div>
            <div>
              <label className="font-medium text-slate-700">Classroom</label>
              <input required value={slotForm.room} onChange={(e) => setSlotForm({ ...slotForm, room: e.target.value })} className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3" />
            </div>
          </div>

          {conflictError ? (
            <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-rose-700">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{conflictError}</span>
            </div>
          ) : null}

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" size="sm" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" size="sm">Save Slot</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
