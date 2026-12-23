"use client";

import React, { useState } from "react";
import { Link2, Trash2 } from "lucide-react";
import { useAuth } from "@/context/auth-context";
import type { UserProfile } from "@/types/auth";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export function ParentChildLinkModal({
  open,
  onClose,
  parentUser,
}: {
  open: boolean;
  onClose: () => void;
  parentUser: UserProfile | null;
}) {
  const { users, linkParentChild, unlinkParentChild } = useAuth();
  const [selectedStudentId, setSelectedStudentId] = useState("");
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  if (!parentUser) return null;

  // Read fresh user record from state so links update immediately
  const liveParent = users.find((u) => u.id === parentUser.id) ?? parentUser;
  const linkedIds = liveParent.linkedStudentIds ?? [];
  const allStudents = users.filter((u) => u.role === "student");
  const linkedStudents = allStudents.filter((s) => linkedIds.includes(s.id));
  const availableStudents = allStudents.filter((s) => !linkedIds.includes(s.id));

  const handleLink = () => {
    if (!selectedStudentId) return;
    const res = linkParentChild(liveParent.id, selectedStudentId);
    if (!res.success) {
      setFeedback({ type: "err", text: res.error ?? "Failed to link student." });
    } else {
      setFeedback({ type: "ok", text: "Student linked to parent account." });
      setSelectedStudentId("");
    }
  };

  const handleUnlink = (studentId: string) => {
    const res = unlinkParentChild(liveParent.id, studentId);
    if (!res.success) {
      setFeedback({ type: "err", text: res.error ?? "Failed to unlink student." });
    } else {
      setFeedback({ type: "ok", text: "Student removed from parent account." });
    }
  };

  return (
    <Modal
      open={open}
      onClose={() => {
        setFeedback(null);
        onClose();
      }}
      title="Manage Linked Children"
      subtitle={`Parent account: ${liveParent.fullName} (${liveParent.employeeOrStudentId})`}
      size="md"
    >
      <div className="space-y-5">
        <div>
          <p className="text-xs font-semibold text-slate-800">
            Currently Linked Children ({linkedStudents.length})
          </p>
          {linkedStudents.length === 0 ? (
            <p className="mt-2 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-3 py-4 text-center text-xs text-slate-500">
              No students are currently linked to this parent account.
            </p>
          ) : (
            <ul className="mt-2 divide-y divide-slate-100 rounded-lg border border-slate-200">
              {linkedStudents.map((stu) => (
                <li key={stu.id} className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                  <div>
                    <p className="text-xs font-semibold text-slate-900">{stu.fullName}</p>
                    <p className="text-[11px] text-slate-500">
                      {stu.gradeSection ?? "Grade unassigned"} · {stu.employeeOrStudentId}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleUnlink(stu.id)}
                    className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Unlink
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="border-t border-slate-100 pt-4">
          <p className="text-xs font-semibold text-slate-800">Link Another Child</p>
          {availableStudents.length === 0 ? (
            <p className="mt-1.5 text-xs text-slate-500">
              All student accounts in the directory are already linked to this parent.
            </p>
          ) : (
            <div className="mt-2 flex flex-col gap-2 sm:flex-row">
              <select
                value={selectedStudentId}
                onChange={(e) => setSelectedStudentId(e.target.value)}
                className="h-9 flex-1 rounded-lg border border-slate-300 bg-white px-3 text-xs focus:border-[#0f2942] focus:outline-none focus:ring-2 focus:ring-[#0f2942]/15"
              >
                <option value="">Select a student...</option>
                {availableStudents.map((stu) => (
                  <option key={stu.id} value={stu.id}>
                    {stu.fullName} — {stu.gradeSection ?? "Unassigned"} ({stu.employeeOrStudentId})
                  </option>
                ))}
              </select>
              <Button size="sm" onClick={handleLink} disabled={!selectedStudentId}>
                <Link2 className="h-3.5 w-3.5" />
                Link Child
              </Button>
            </div>
          )}
        </div>

        {feedback ? (
          <Badge variant={feedback.type === "ok" ? "success" : "danger"}>{feedback.text}</Badge>
        ) : null}

        <div className="flex justify-end border-t border-slate-100 pt-3">
          <Button variant="outline" size="sm" onClick={onClose}>
            Done
          </Button>
        </div>
      </div>
    </Modal>
  );
}
