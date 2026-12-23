"use client";

import React, { useMemo, useState } from "react";
import { Plus, Users } from "lucide-react";
import { useAcademic } from "@/context/academic-context";
import { useAuth } from "@/context/auth-context";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Modal } from "@/components/ui/modal";

export function ClassesSectionsView({
  readOnly = false,
  teacherOnlyId,
}: {
  readOnly?: boolean;
  teacherOnlyId?: string;
}) {
  const { users } = useAuth();
  const {
    classSections,
    academicYears,
    activeYear,
    students,
    getYearLabel,
    getTeacherName,
    createClassSection,
    updateClassSection,
  } = useAcademic();

  const [yearFilter, setYearFilter] = useState(activeYear.id);
  const [modalOpen, setModalOpen] = useState(false);
  const [rosterClassId, setRosterClassId] = useState<string | null>(null);
  const [grade, setGrade] = useState("Grade 6");
  const [section, setSection] = useState("A");
  const [room, setRoom] = useState("Room 201");
  const [teacherId, setTeacherId] = useState("usr-teacher-01");
  const [capacity, setCapacity] = useState("35");
  const [error, setError] = useState<string | null>(null);

  const teachers = useMemo(() => users.filter((u) => u.role === "teacher"), [users]);

  const rows = useMemo(() => {
    return classSections.filter((c) => {
      if (yearFilter !== "all" && c.academicYearId !== yearFilter) return false;
      if (teacherOnlyId) {
        const teacher = users.find((u) => u.id === teacherOnlyId);
        const matchesAssigned = teacher?.assignedClasses?.includes(`${c.grade}-${c.section}`);
        return c.classTeacherId === teacherOnlyId || Boolean(matchesAssigned);
      }
      return true;
    });
  }, [classSections, yearFilter, teacherOnlyId, users]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = createClassSection({
      academicYearId: activeYear.id,
      grade: grade.trim(),
      section: section.trim().toUpperCase(),
      room: room.trim(),
      classTeacherId: teacherId,
      capacity: Math.max(10, Number(capacity) || 35),
    });
    if (!res.ok) {
      setError(res.error ?? "Unable to create class section.");
      return;
    }
    setModalOpen(false);
  };

  const rosterStudents = rosterClassId
    ? students.filter((s) => s.classSectionId === rosterClassId)
    : [];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <select
            value={yearFilter}
            onChange={(e) => setYearFilter(e.target.value)}
            className="h-9 rounded-lg border border-slate-300 bg-white px-3 text-xs"
          >
            <option value="all">All Academic Years</option>
            {academicYears.map((y) => (
              <option key={y.id} value={y.id}>
                {y.label} {y.isActive ? "(Active)" : ""}
              </option>
            ))}
          </select>
        </div>
        {!readOnly ? (
          <Button size="sm" onClick={() => { setError(null); setModalOpen(true); }}>
            <Plus className="h-4 w-4" />
            Add Class / Section
          </Button>
        ) : null}
      </div>

      <Card>
        <CardHeader
          title="Classes & Sections"
          subtitle="Duplicate class-section combinations within the same academic year are prevented automatically"
        />
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3">Class & Section</th>
                <th className="px-5 py-3">Academic Year</th>
                <th className="px-5 py-3">Room</th>
                <th className="px-5 py-3">Class Teacher</th>
                <th className="px-5 py-3">Students</th>
                <th className="px-5 py-3 text-right">Roster</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((cls) => {
                const count = students.filter(
                  (s) => s.classSectionId === cls.id && s.status !== "transferred"
                ).length;

                return (
                  <tr key={cls.id} className="hover:bg-slate-50/60">
                    <td className="px-5 py-3.5 text-xs font-semibold text-slate-900">
                      {cls.grade}-{cls.section}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-600">
                      {getYearLabel(cls.academicYearId)}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-600">{cls.room}</td>
                    <td className="px-5 py-3.5 text-xs">
                      {!readOnly ? (
                        <select
                          aria-label={`Assign class teacher for ${cls.grade}-${cls.section}`}
                          value={cls.classTeacherId}
                          onChange={(e) =>
                            updateClassSection(cls.id, { classTeacherId: e.target.value })
                          }
                          className="h-8 rounded-md border border-slate-300 bg-white px-2 text-xs"
                        >
                          {teachers.map((t) => (
                            <option key={t.id} value={t.id}>{t.fullName}</option>
                          ))}
                        </select>
                      ) : (
                        <span className="text-slate-700">{getTeacherName(cls.classTeacherId)}</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-xs tabular-nums">
                      <Badge variant="neutral">
                        {count} / {cls.capacity}
                      </Badge>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <Button variant="outline" size="sm" onClick={() => setRosterClassId(cls.id)}>
                        <Users className="h-3.5 w-3.5" />
                        Students
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create Class / Section" subtitle={`Academic Year: ${activeYear.label}`} size="sm">
        <form onSubmit={handleCreate} className="space-y-3 text-xs">
          <div>
            <label className="font-medium text-slate-700">Class / Grade *</label>
            <input required value={grade} onChange={(e) => setGrade(e.target.value)} className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-medium text-slate-700">Section *</label>
              <input required maxLength={2} value={section} onChange={(e) => setSection(e.target.value)} className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3" />
            </div>
            <div>
              <label className="font-medium text-slate-700">Capacity</label>
              <input type="number" value={capacity} onChange={(e) => setCapacity(e.target.value)} className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3" />
            </div>
          </div>
          <div>
            <label className="font-medium text-slate-700">Classroom *</label>
            <input required value={room} onChange={(e) => setRoom(e.target.value)} className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3" />
          </div>
          <div>
            <label className="font-medium text-slate-700">Class Teacher</label>
            <select value={teacherId} onChange={(e) => setTeacherId(e.target.value)} className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5">
              {teachers.map((t) => (
                <option key={t.id} value={t.id}>{t.fullName}</option>
              ))}
            </select>
          </div>
          {error ? (
            <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-rose-700">{error}</p>
          ) : null}
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" size="sm" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" size="sm">Create</Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(rosterClassId)}
        onClose={() => setRosterClassId(null)}
        title="Class-wise Student List"
        subtitle={`${rosterStudents.length} enrolled record(s) in preview directory`}
        size="md"
      >
        {rosterStudents.length === 0 ? (
          <p className="py-6 text-center text-xs text-slate-500">No students assigned to this section yet.</p>
        ) : (
          <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
            {rosterStudents.map((s) => (
              <div key={s.id} className="flex items-center justify-between px-4 py-2.5 text-xs">
                <div>
                  <p className="font-semibold text-slate-900">{s.fullName}</p>
                  <p className="font-mono text-[11px] text-slate-500">{s.studentId} · Roll {s.rollNumber}</p>
                </div>
                <Badge variant={s.status === "active" ? "success" : "warning"}>{s.status}</Badge>
              </div>
            ))}
          </div>
        )}
      </Modal>
    </div>
  );
}
