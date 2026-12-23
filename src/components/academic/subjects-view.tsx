"use client";

import React, { useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { useAcademic } from "@/context/academic-context";
import { useAuth } from "@/context/auth-context";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Modal } from "@/components/ui/modal";

export function SubjectsView({
  readOnly = false,
  teacherOnlyId,
}: {
  readOnly?: boolean;
  teacherOnlyId?: string;
}) {
  const { users } = useAuth();
  const {
    subjects,
    classSections,
    activeYear,
    getClassLabel,
    getTeacherName,
    getYearLabel,
    createSubject,
    updateSubject,
  } = useAcademic();

  const [open, setOpen] = useState(false);
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [selectedClassIds, setSelectedClassIds] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  const teachers = useMemo(() => users.filter((u) => u.role === "teacher"), [users]);

  const rows = useMemo(() => {
    if (!teacherOnlyId) return subjects;
    return subjects.filter((s) => Object.values(s.teacherAssignments).includes(teacherOnlyId));
  }, [subjects, teacherOnlyId]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = createSubject({
      academicYearId: activeYear.id,
      code: code.trim().toUpperCase(),
      name: name.trim(),
      description: description.trim(),
      isActive: true,
      classSectionIds: selectedClassIds,
      teacherAssignments: {},
    });
    if (!res.ok) {
      setError(res.error ?? "Unable to create subject.");
      return;
    }
    setOpen(false);
    setCode("");
    setName("");
    setDescription("");
    setSelectedClassIds([]);
  };

  return (
    <div className="space-y-4">
      {!readOnly ? (
        <div className="flex justify-end">
          <Button size="sm" onClick={() => { setError(null); setOpen(true); }}>
            <Plus className="h-4 w-4" />
            Add Subject
          </Button>
        </div>
      ) : null}

      <Card>
        <CardHeader
          title="Subject Management"
          subtitle="Subject codes, class-wise assignments, and faculty allocations"
        />
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3">Subject</th>
                <th className="px-5 py-3">Year</th>
                <th className="px-5 py-3">Assigned Classes & Teachers</th>
                <th className="px-5 py-3">Status</th>
                {!readOnly ? <th className="px-5 py-3 text-right">Action</th> : null}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((sub) => (
                <tr key={sub.id} className="hover:bg-slate-50/60">
                  <td className="px-5 py-3.5 text-xs">
                    <div className="flex items-center gap-2">
                      <Badge variant="navy">{sub.code}</Badge>
                      <span className="font-semibold text-slate-900">{sub.name}</span>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-500">{sub.description}</p>
                  </td>
                  <td className="px-5 py-3.5 text-xs text-slate-600">{getYearLabel(sub.academicYearId)}</td>
                  <td className="px-5 py-3.5 text-xs">
                    <div className="space-y-1.5">
                      {sub.classSectionIds.length === 0 ? (
                        <span className="text-slate-400">No classes assigned</span>
                      ) : (
                        sub.classSectionIds.map((cid) => (
                          <div key={cid} className="flex flex-wrap items-center gap-2">
                            <Badge variant="neutral">{getClassLabel(cid)}</Badge>
                            {!readOnly ? (
                              <select
                                aria-label={`Teacher for ${sub.name} ${getClassLabel(cid)}`}
                                value={sub.teacherAssignments[cid] ?? ""}
                                onChange={(e) =>
                                  updateSubject(sub.id, {
                                    teacherAssignments: {
                                      ...sub.teacherAssignments,
                                      [cid]: e.target.value,
                                    },
                                  })
                                }
                                className="h-7 rounded border border-slate-300 bg-white px-2 text-[11px]"
                              >
                                <option value="">Unassigned</option>
                                {teachers.map((t) => (
                                  <option key={t.id} value={t.id}>{t.fullName}</option>
                                ))}
                              </select>
                            ) : (
                              <span className="text-[11px] text-slate-600">
                                {getTeacherName(sub.teacherAssignments[cid] ?? "")}
                              </span>
                            )}
                          </div>
                        ))
                      )}
                    </div>
                  </td>
                  <td className="px-5 py-3.5">
                    <Badge variant={sub.isActive ? "success" : "danger"}>
                      {sub.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </td>
                  {!readOnly ? (
                    <td className="px-5 py-3.5 text-right">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => updateSubject(sub.id, { isActive: !sub.isActive })}
                      >
                        {sub.isActive ? "Deactivate" : "Activate"}
                      </Button>
                    </td>
                  ) : null}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal open={open} onClose={() => setOpen(false)} title="Add Subject" subtitle={`Academic Year: ${activeYear.label}`} size="md">
        <form onSubmit={handleCreate} className="space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-medium text-slate-700">Subject Code *</label>
              <input required placeholder="HIST-8" value={code} onChange={(e) => setCode(e.target.value)} className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3" />
            </div>
            <div>
              <label className="font-medium text-slate-700">Subject Name *</label>
              <input required placeholder="History" value={name} onChange={(e) => setName(e.target.value)} className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3" />
            </div>
          </div>
          <div>
            <label className="font-medium text-slate-700">Description</label>
            <textarea rows={2} value={description} onChange={(e) => setDescription(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" />
          </div>
          <div>
            <p className="font-medium text-slate-700">Assign to Classes ({activeYear.label})</p>
            <div className="mt-1.5 flex flex-wrap gap-2">
              {classSections
                .filter((c) => c.academicYearId === activeYear.id)
                .map((c) => {
                  const checked = selectedClassIds.includes(c.id);
                  return (
                    <label key={c.id} className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 px-2.5 py-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) =>
                          setSelectedClassIds((prev) =>
                            e.target.checked ? [...prev, c.id] : prev.filter((id) => id !== c.id)
                          )
                        }
                      />
                      <span>{c.grade}-{c.section}</span>
                    </label>
                  );
                })}
            </div>
          </div>
          {error ? <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-rose-700">{error}</p> : null}
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" size="sm" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" size="sm">Create Subject</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
