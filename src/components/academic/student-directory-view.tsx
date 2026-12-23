"use client";

import React, { useMemo, useState } from "react";
import { ArrowUpDown, Eye, Search, UserPlus } from "lucide-react";
import { useAcademic } from "@/context/academic-context";
import { useAuth } from "@/context/auth-context";
import type { StudentStatus } from "@/types/academic";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Modal } from "@/components/ui/modal";
import { StudentProfileModal } from "./student-profile-view";

const PAGE_SIZE = 6;

export function StudentDirectoryView({
  mode = "admin",
}: {
  /** admin = Principal/Office full registration & docs; teacher = assigned classes read-only */
  mode?: "admin" | "teacher";
}) {
  const { currentUser } = useAuth();
  const {
    students,
    classSections,
    academicYears,
    activeYear,
    getClassLabel,
    getYearLabel,
    registerStudent,
  } = useAcademic();

  const canEdit = mode === "admin" && (currentUser?.role === "principal" || currentUser?.role === "office");

  const [query, setQuery] = useState("");
  const [yearFilter, setYearFilter] = useState<string>("all");
  const [classFilter, setClassFilter] = useState<string>("all");
  const [sectionFilter, setSectionFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | StudentStatus>("all");
  const [sortAsc, setSortAsc] = useState(true);
  const [page, setPage] = useState(1);

  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
  const [registerOpen, setRegisterOpen] = useState(false);
  const [regError, setRegError] = useState<string | null>(null);

  const [form, setForm] = useState({
    studentId: "",
    admissionNumber: "",
    fullName: "",
    dob: "2014-05-10",
    gender: "Female" as "Male" | "Female" | "Other",
    address: "",
    classSectionId: classSections[0]?.id ?? "",
    rollNumber: "",
    guardianName: "",
    guardianRelationship: "Father",
    guardianPhone: "",
    guardianEmail: "",
    emergencyContact: "",
  });

  // Restrict Teachers strictly to their assigned classes/subjects
  const teacherClassIds = useMemo(() => {
    if (mode !== "teacher" || !currentUser) return null;
    const assignedNames = currentUser.assignedClasses ?? [];
    return classSections
      .filter(
        (c) =>
          c.classTeacherId === currentUser.id ||
          assignedNames.includes(`${c.grade}-${c.section}`)
      )
      .map((c) => c.id);
  }, [mode, currentUser, classSections]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return students
      .filter((s) => {
        if (teacherClassIds && !teacherClassIds.includes(s.classSectionId)) return false;
        if (yearFilter !== "all" && s.academicYearId !== yearFilter) return false;
        const cls = classSections.find((c) => c.id === s.classSectionId);
        if (classFilter !== "all" && cls?.grade !== classFilter) return false;
        if (sectionFilter !== "all" && cls?.section !== sectionFilter) return false;
        if (statusFilter !== "all" && s.status !== statusFilter) return false;
        if (!q) return true;
        return (
          s.fullName.toLowerCase().includes(q) ||
          s.studentId.toLowerCase().includes(q) ||
          s.admissionNumber.toLowerCase().includes(q)
        );
      })
      .sort((a, b) =>
        sortAsc
          ? a.fullName.localeCompare(b.fullName)
          : b.fullName.localeCompare(a.fullName)
      );
  }, [students, teacherClassIds, yearFilter, classFilter, sectionFilter, statusFilter, query, classSections, sortAsc]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageRows = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const uniqueGrades = Array.from(new Set(classSections.map((c) => c.grade)));
  const uniqueSections = Array.from(new Set(classSections.map((c) => c.section)));

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    setRegError(null);
    const res = registerStudent({
      ...form,
      admissionDate: new Date().toISOString().slice(0, 10),
      academicYearId: activeYear.id,
      status: "pending",
      guardianAddress: form.address,
    });
    if (!res.ok) {
      setRegError(res.error ?? "Failed to register student.");
      return;
    }
    setRegisterOpen(false);
    setForm({
      studentId: "",
      admissionNumber: "",
      fullName: "",
      dob: "2014-05-10",
      gender: "Female",
      address: "",
      classSectionId: classSections[0]?.id ?? "",
      rollNumber: "",
      guardianName: "",
      guardianRelationship: "Father",
      guardianPhone: "",
      guardianEmail: "",
      emergencyContact: "",
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-medium text-slate-500">
            {mode === "teacher"
              ? "Authorized Roster · Assigned Classes Only (Read-Only)"
              : "Student Directory · Profiles, Documents, Transfers & History"}
          </p>
          <h1 className="mt-0.5 text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">
            {mode === "teacher" ? "My Class Students" : "Student Management"}
          </h1>
        </div>
        {canEdit ? (
          <Button size="sm" onClick={() => setRegisterOpen(true)}>
            <UserPlus className="h-4 w-4" />
            Register Student
          </Button>
        ) : null}
      </div>

      <Card>
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1 lg:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search name, ID, or admission no..."
              className="h-9 w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-xs focus:border-[#0f2942] focus:outline-none"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <select
              aria-label="Filter academic year"
              value={yearFilter}
              onChange={(e) => { setYearFilter(e.target.value); setPage(1); }}
              className="h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-xs"
            >
              <option value="all">All Years</option>
              {academicYears.map((y) => (
                <option key={y.id} value={y.id}>{y.label}</option>
              ))}
            </select>
            <select
              aria-label="Filter class"
              value={classFilter}
              onChange={(e) => { setClassFilter(e.target.value); setPage(1); }}
              className="h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-xs"
            >
              <option value="all">All Classes</option>
              {uniqueGrades.map((g) => (
                <option key={g} value={g}>{g}</option>
              ))}
            </select>
            <select
              aria-label="Filter section"
              value={sectionFilter}
              onChange={(e) => { setSectionFilter(e.target.value); setPage(1); }}
              className="h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-xs"
            >
              <option value="all">All Sections</option>
              {uniqueSections.map((s) => (
                <option key={s} value={s}>Sec {s}</option>
              ))}
            </select>
            <select
              aria-label="Filter status"
              value={statusFilter}
              onChange={(e) => { setStatusFilter(e.target.value as "all" | StudentStatus); setPage(1); }}
              className="h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-xs"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active</option>
              <option value="pending">Pending</option>
              <option value="inactive">Inactive</option>
              <option value="transferred">Transferred</option>
              <option value="graduated">Graduated</option>
            </select>
            <Button variant="outline" size="sm" onClick={() => setSortAsc((v) => !v)}>
              <ArrowUpDown className="h-3.5 w-3.5" />
              {sortAsc ? "A–Z" : "Z–A"}
            </Button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3">Student</th>
                <th className="px-5 py-3">Class & Year</th>
                <th className="px-5 py-3">Guardian Contact</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Profile</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pageRows.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center text-xs text-slate-500">
                    No student records match your current filters.
                  </td>
                </tr>
              ) : (
                pageRows.map((stu) => (
                  <tr key={stu.id} className="hover:bg-slate-50/60">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#0f2942]/10 text-xs font-semibold text-[#0f2942]">
                          {stu.avatarInitials}
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-slate-900">{stu.fullName}</p>
                          <p className="font-mono text-[11px] text-slate-500">
                            {stu.studentId} · Adm {stu.admissionNumber}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-xs">
                      <p className="font-medium text-slate-800">
                        {getClassLabel(stu.classSectionId)} · Roll {stu.rollNumber}
                      </p>
                      <p className="text-[11px] text-slate-500">{getYearLabel(stu.academicYearId)}</p>
                    </td>
                    <td className="px-5 py-3.5 text-xs">
                      <p className="font-medium text-slate-800">{stu.guardianName}</p>
                      <p className="text-[11px] text-slate-500">{stu.guardianPhone}</p>
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge
                        variant={
                          stu.status === "active"
                            ? "success"
                            : stu.status === "pending"
                            ? "warning"
                            : "danger"
                        }
                      >
                        {stu.status}
                      </Badge>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setSelectedStudentId(stu.id)}
                      >
                        <Eye className="h-3.5 w-3.5" />
                        View
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
          <span>
            Showing {pageRows.length} of {filtered.length} students
          </span>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={currentPage <= 1}
              onClick={() => setPage((p) => p - 1)}
            >
              Prev
            </Button>
            <span className="tabular-nums">
              Page {currentPage} / {totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={currentPage >= totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      </Card>

      <StudentProfileModal
        studentId={selectedStudentId}
        canEdit={canEdit}
        onClose={() => setSelectedStudentId(null)}
      />

      <Modal
        open={registerOpen}
        onClose={() => setRegisterOpen(false)}
        title="Register New Student"
        subtitle={`Academic Year: ${activeYear.label}`}
        size="lg"
      >
        <form onSubmit={handleRegister} className="space-y-4 text-xs">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="font-medium text-slate-700">Full Name *</label>
              <input required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3" />
            </div>
            <div>
              <label className="font-medium text-slate-700">Student ID *</label>
              <input required placeholder="STU-2026-0999" value={form.studentId} onChange={(e) => setForm({ ...form, studentId: e.target.value })} className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3" />
            </div>
            <div>
              <label className="font-medium text-slate-700">Admission Number *</label>
              <input required placeholder="ADM-2026-0400" value={form.admissionNumber} onChange={(e) => setForm({ ...form, admissionNumber: e.target.value })} className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3" />
            </div>
            <div>
              <label className="font-medium text-slate-700">Class & Section *</label>
              <select value={form.classSectionId} onChange={(e) => setForm({ ...form, classSectionId: e.target.value })} className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5">
                {classSections.filter((c) => c.academicYearId === activeYear.id).map((c) => (
                  <option key={c.id} value={c.id}>{c.grade}-{c.section}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="font-medium text-slate-700">Roll Number</label>
              <input required placeholder="25" value={form.rollNumber} onChange={(e) => setForm({ ...form, rollNumber: e.target.value })} className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3" />
            </div>
            <div>
              <label className="font-medium text-slate-700">Date of Birth</label>
              <input type="date" value={form.dob} onChange={(e) => setForm({ ...form, dob: e.target.value })} className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3" />
            </div>
            <div>
              <label className="font-medium text-slate-700">Guardian Name *</label>
              <input required value={form.guardianName} onChange={(e) => setForm({ ...form, guardianName: e.target.value })} className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3" />
            </div>
            <div>
              <label className="font-medium text-slate-700">Guardian Phone *</label>
              <input required value={form.guardianPhone} onChange={(e) => setForm({ ...form, guardianPhone: e.target.value })} className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3" />
            </div>
            <div>
              <label className="font-medium text-slate-700">Guardian Email</label>
              <input type="email" value={form.guardianEmail} onChange={(e) => setForm({ ...form, guardianEmail: e.target.value })} className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3" />
            </div>
            <div>
              <label className="font-medium text-slate-700">Emergency Contact</label>
              <input value={form.emergencyContact} onChange={(e) => setForm({ ...form, emergencyContact: e.target.value })} className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3" />
            </div>
          </div>
          <div>
            <label className="font-medium text-slate-700">Address *</label>
            <input required value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-3" />
          </div>
          {regError ? (
            <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-rose-700">{regError}</p>
          ) : null}
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
            <Button variant="outline" size="sm" onClick={() => setRegisterOpen(false)}>Cancel</Button>
            <Button type="submit" size="sm">Register Student</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
