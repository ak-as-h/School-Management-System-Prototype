"use client";

import React from "react";
import { useAuth } from "@/context/auth-context";
import { useAcademic } from "@/context/academic-context";
import { HomeworkView } from "./homework-view";
import { ExaminationsView } from "./examinations-view";
import { TimetableView } from "./timetable-view";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export function ParentAcademicWrapper({
  view,
}: {
  view: "children" | "homework" | "examinations" | "progress";
}) {
  const { currentUser, activeChildId } = useAuth();
  const { students, getClassLabel, getYearLabel } = useAcademic();

  const linkedIds = currentUser?.linkedStudentIds ?? [];
  const linkedStudents = students.filter((s) => linkedIds.includes(s.id));
  const selectedId =
    activeChildId && linkedIds.includes(activeChildId) ? activeChildId : linkedIds[0];

  if (view === "children") {
    return (
      <div className="space-y-5">
        <div>
          <p className="text-xs font-medium text-slate-500">Linked Children Profiles (Read-Only)</p>
          <h1 className="mt-0.5 text-xl font-semibold text-slate-900">My Children</h1>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {linkedStudents.map((stu) => (
            <Card key={stu.id}>
              <CardHeader
                title={stu.fullName}
                subtitle={`${getClassLabel(stu.classSectionId)} · ${getYearLabel(stu.academicYearId)}`}
                action={<Badge variant={stu.status === "active" ? "success" : "warning"}>{stu.status}</Badge>}
              />
              <CardBody className="grid grid-cols-2 gap-3 text-xs">
                <div><span className="text-slate-500">Student ID</span><p className="font-mono font-medium text-slate-900">{stu.studentId}</p></div>
                <div><span className="text-slate-500">Admission No.</span><p className="font-mono font-medium text-slate-900">{stu.admissionNumber}</p></div>
                <div><span className="text-slate-500">Roll No.</span><p className="font-medium text-slate-900">{stu.rollNumber}</p></div>
                <div><span className="text-slate-500">DOB</span><p className="font-medium text-slate-900">{stu.dob}</p></div>
              </CardBody>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (view === "homework") return <HomeworkView mode="readonly" scopedStudentId={selectedId} />;
  if (view === "examinations") return <ExaminationsView mode="readonly" scopedStudentId={selectedId} initialTab="results" />;
  return <ExaminationsView mode="readonly" scopedStudentId={selectedId} initialTab="results" />;
}

export function StudentAcademicWrapper({
  view,
}: {
  view: "profile" | "timetable" | "homework" | "examinations" | "results";
}) {
  const { currentUser } = useAuth();
  const { students, getClassLabel, getYearLabel } = useAcademic();

  const selfStudent = students.find(
    (s) =>
      s.id === currentUser?.id ||
      s.linkedUserId === currentUser?.id ||
      (currentUser?.employeeOrStudentId && s.studentId === currentUser.employeeOrStudentId)
  );

  if (view === "profile") {
    if (!selfStudent) return <p className="text-xs text-slate-500">Student profile not found.</p>;
    return (
      <Card>
        <CardHeader
          title={selfStudent.fullName}
          subtitle={`${getClassLabel(selfStudent.classSectionId)} · ${getYearLabel(selfStudent.academicYearId)}`}
          action={<Badge variant="success">{selfStudent.status}</Badge>}
        />
        <CardBody className="grid gap-4 text-xs sm:grid-cols-2 lg:grid-cols-3">
          <div><span className="text-slate-500">Student ID</span><p className="mt-0.5 font-mono font-medium text-slate-900">{selfStudent.studentId}</p></div>
          <div><span className="text-slate-500">Admission Number</span><p className="mt-0.5 font-mono font-medium text-slate-900">{selfStudent.admissionNumber}</p></div>
          <div><span className="text-slate-500">Roll Number</span><p className="mt-0.5 font-medium text-slate-900">{selfStudent.rollNumber}</p></div>
          <div><span className="text-slate-500">Date of Birth</span><p className="mt-0.5 font-medium text-slate-900">{selfStudent.dob}</p></div>
          <div><span className="text-slate-500">Guardian</span><p className="mt-0.5 font-medium text-slate-900">{selfStudent.guardianName} ({selfStudent.guardianPhone})</p></div>
          <div><span className="text-slate-500">Address</span><p className="mt-0.5 font-medium text-slate-900">{selfStudent.address}</p></div>
        </CardBody>
      </Card>
    );
  }

  if (view === "timetable") return <TimetableView mode="student" fixedClassSectionId={selfStudent?.classSectionId} />;
  if (view === "homework") return <HomeworkView mode="readonly" scopedStudentId={selfStudent?.id} />;
  if (view === "examinations") return <ExaminationsView mode="readonly" scopedStudentId={selfStudent?.id} initialTab="timetable" />;
  return <ExaminationsView mode="readonly" scopedStudentId={selfStudent?.id} initialTab="results" />;
}
