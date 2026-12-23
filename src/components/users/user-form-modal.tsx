"use client";

import React, { useEffect, useState } from "react";
import { ROLE_DEFINITIONS } from "@/config/roles";
import { useAuth } from "@/context/auth-context";
import { canModifyUserRole, canToggleUserStatus } from "@/lib/rbac";
import type { AccountStatus, UserProfile, UserRole } from "@/types/auth";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";

const MANAGEABLE_ROLES: Exclude<UserRole, "principal">[] = [
  "teacher",
  "office",
  "accountant",
  "parent",
  "student",
];

export function UserFormModal({
  open,
  onClose,
  editingUser,
}: {
  open: boolean;
  onClose: () => void;
  editingUser: UserProfile | null;
}) {
  const { currentUser, createUser, updateUser } = useAuth();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState<UserRole>("teacher");
  const [status, setStatus] = useState<AccountStatus>("active");
  const [department, setDepartment] = useState("");
  const [designation, setDesignation] = useState("");
  const [gradeSection, setGradeSection] = useState("");
  const [hrAuthorized, setHrAuthorized] = useState(false);
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);

  const isEditingSelf = editingUser ? editingUser.id === currentUser?.id : false;
  const allowRoleChange = editingUser ? canModifyUserRole(currentUser, editingUser.id) : true;
  const allowStatusChange = editingUser ? canToggleUserStatus(currentUser, editingUser.id) : true;

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (editingUser) {
      setFullName(editingUser.fullName);
      setEmail(editingUser.email);
      setPhone(editingUser.phone);
      setRole(editingUser.role);
      setStatus(editingUser.status);
      setDepartment(editingUser.department ?? "");
      setDesignation(editingUser.designation ?? "");
      setGradeSection(editingUser.gradeSection ?? "");
      setHrAuthorized(Boolean(editingUser.hrAuthorized));
      setNotes(editingUser.notes ?? "");
    } else {
      setFullName("");
      setEmail("");
      setPhone("");
      setRole("teacher");
      setStatus("pending");
      setDepartment("");
      setDesignation("");
      setGradeSection("");
      setHrAuthorized(false);
      setNotes("");
    }
  }, [open, editingUser]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (editingUser) {
      const res = updateUser(editingUser.id, {
        fullName,
        email,
        phone,
        role: allowRoleChange ? role : editingUser.role,
        status: allowStatusChange ? status : editingUser.status,
        department,
        designation,
        gradeSection,
        hrAuthorized: role === "office" ? hrAuthorized : false,
        notes,
      });
      if (!res.success) {
        setError(res.error ?? "Failed to update user.");
        return;
      }
      onClose();
      return;
    }

    const res = createUser({
      fullName,
      email,
      phone,
      role: role as Exclude<UserRole, "principal">,
      status,
      department,
      designation,
      gradeSection,
      hrAuthorized: role === "office" ? hrAuthorized : false,
      notes,
    });
    if (!res.success) {
      setError(res.error ?? "Failed to create user.");
      return;
    }
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingUser ? "Edit User Account" : "Create New User Account"}
      subtitle={
        editingUser
          ? `Updating profile for ${editingUser.employeeOrStudentId}`
          : "Provision a teacher, office staff, accountant, parent, or student account."
      }
      size="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-slate-700">Full Name *</label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g., Priya Nair"
              className="mt-1 h-9.5 w-full rounded-lg border border-slate-300 px-3 text-sm focus:border-[#0f2942] focus:outline-none focus:ring-2 focus:ring-[#0f2942]/15"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">Email Address *</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@oakridge.edu"
              className="mt-1 h-9.5 w-full rounded-lg border border-slate-300 px-3 text-sm focus:border-[#0f2942] focus:outline-none focus:ring-2 focus:ring-[#0f2942]/15"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">Phone Number</label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98450 00000"
              className="mt-1 h-9.5 w-full rounded-lg border border-slate-300 px-3 text-sm focus:border-[#0f2942] focus:outline-none focus:ring-2 focus:ring-[#0f2942]/15"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">Assigned Role *</label>
            <select
              value={role}
              disabled={!allowRoleChange}
              onChange={(e) => setRole(e.target.value as UserRole)}
              className="mt-1 h-9.5 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm focus:border-[#0f2942] focus:outline-none focus:ring-2 focus:ring-[#0f2942]/15 disabled:bg-slate-100 disabled:text-slate-500"
            >
              {editingUser?.role === "principal" ? (
                <option value="principal">{ROLE_DEFINITIONS.principal.label}</option>
              ) : null}
              {MANAGEABLE_ROLES.map((r) => (
                <option key={r} value={r}>
                  {ROLE_DEFINITIONS[r].label}
                </option>
              ))}
            </select>
            {isEditingSelf ? (
              <p className="mt-1 text-[11px] text-amber-700">
                Security policy: you cannot change your own role.
              </p>
            ) : null}
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">Account Status *</label>
            <select
              value={status}
              disabled={!allowStatusChange}
              onChange={(e) => setStatus(e.target.value as AccountStatus)}
              className="mt-1 h-9.5 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm focus:border-[#0f2942] focus:outline-none focus:ring-2 focus:ring-[#0f2942]/15 disabled:bg-slate-100 disabled:text-slate-500"
            >
              <option value="active">Active</option>
              <option value="pending">Pending Verification</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
          {role === "student" ? (
            <div>
              <label className="block text-xs font-medium text-slate-700">Grade & Section</label>
              <input
                type="text"
                value={gradeSection}
                onChange={(e) => setGradeSection(e.target.value)}
                placeholder="e.g., Grade 7-A"
                className="mt-1 h-9.5 w-full rounded-lg border border-slate-300 px-3 text-sm focus:border-[#0f2942] focus:outline-none focus:ring-2 focus:ring-[#0f2942]/15"
              />
            </div>
          ) : (
            <div>
              <label className="block text-xs font-medium text-slate-700">Department</label>
              <input
                type="text"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                placeholder="e.g., Sciences / Admissions"
                className="mt-1 h-9.5 w-full rounded-lg border border-slate-300 px-3 text-sm focus:border-[#0f2942] focus:outline-none focus:ring-2 focus:ring-[#0f2942]/15"
              />
            </div>
          )}
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700">
            Designation / Roll Note
          </label>
          <input
            type="text"
            value={designation}
            onChange={(e) => setDesignation(e.target.value)}
            placeholder={role === "student" ? "e.g., Roll No. 18" : "e.g., Class Teacher — Grade 7-A"}
            className="mt-1 h-9.5 w-full rounded-lg border border-slate-300 px-3 text-sm focus:border-[#0f2942] focus:outline-none focus:ring-2 focus:ring-[#0f2942]/15"
          />
        </div>

        {role === "office" ? (
          <label className="flex items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs cursor-pointer">
            <input
              type="checkbox"
              checked={hrAuthorized}
              onChange={(e) => setHrAuthorized(e.target.checked)}
              className="mt-0.5 rounded border-slate-300"
            />
            <span>
              <strong className="text-slate-900">HR-Authorized Personnel (Amy Access)</strong>
              <span className="mt-0.5 block text-[11px] text-slate-500">
                Grants this Office Staff account scoped access to the Amy HR Agent.
              </span>
            </span>
          </label>
        ) : null}

        <div>
          <label className="block text-xs font-medium text-slate-700">Administrative Notes</label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Optional internal note"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#0f2942] focus:outline-none focus:ring-2 focus:ring-[#0f2942]/15"
          />
        </div>

        {!editingUser ? (
          <p className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] text-slate-600">
            New accounts are flagged for secure credential setup upon onboarding. Passwords are not stored in browser state during Phase 1.
          </p>
        ) : null}

        {error ? (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
            {error}
          </div>
        ) : null}

        <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit">{editingUser ? "Save Changes" : "Create Account"}</Button>
        </div>
      </form>
    </Modal>
  );
}
