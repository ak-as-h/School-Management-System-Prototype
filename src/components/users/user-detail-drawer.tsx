"use client";

import React from "react";
import { KeyRound, Link2, Shield, X } from "lucide-react";
import { PERMISSION_LABELS } from "@/config/permissions";
import { ROLE_DEFINITIONS } from "@/config/roles";
import { useAuth } from "@/context/auth-context";
import { getRolePermissions } from "@/lib/rbac";
import { formatShortDate } from "@/lib/utils";
import type { UserProfile } from "@/types/auth";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export function UserDetailDrawer({
  userId,
  onClose,
  onEdit,
  onManageLinks,
  onResetCredentials,
}: {
  userId: string | null;
  onClose: () => void;
  onEdit: (user: UserProfile) => void;
  onManageLinks: (user: UserProfile) => void;
  onResetCredentials: (user: UserProfile) => void;
}) {
  const { users } = useAuth();
  if (!userId) return null;

  const user = users.find((u) => u.id === userId);
  if (!user) return null;

  const roleDef = ROLE_DEFINITIONS[user.role];
  const permissions = getRolePermissions(user.role);
  const linkedChildren =
    user.role === "parent"
      ? users.filter((u) => user.linkedStudentIds?.includes(u.id))
      : [];
  const linkedParents =
    user.role === "student"
      ? users.filter((u) => user.linkedParentIds?.includes(u.id))
      : [];

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/35"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex h-full w-full max-w-md flex-col border-l border-slate-200 bg-white shadow-xl">
        <div className="flex items-start justify-between border-b border-slate-100 px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#0f2942] text-sm font-semibold text-white">
              {user.avatarInitials}
            </div>
            <div>
              <h2 className="text-sm font-semibold text-slate-900">{user.fullName}</h2>
              <p className="text-xs text-slate-500">{user.employeeOrStudentId}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close user details"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
          <div className="flex flex-wrap gap-2">
            <Badge variant="navy">{roleDef.shortLabel}</Badge>
            <Badge
              variant={
                user.status === "active"
                  ? "success"
                  : user.status === "pending"
                  ? "warning"
                  : "danger"
              }
            >
              {user.status}
            </Badge>
            {user.credentialResetRequired ? (
              <Badge variant="warning">Reset pending</Badge>
            ) : null}
          </div>

          <dl className="grid grid-cols-2 gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs">
            <div className="col-span-2">
              <dt className="text-slate-500">Email</dt>
              <dd className="mt-0.5 font-medium text-slate-900 break-all">{user.email}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Phone</dt>
              <dd className="mt-0.5 font-medium text-slate-900">{user.phone}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Last Login</dt>
              <dd className="mt-0.5 font-medium text-slate-900">{formatShortDate(user.lastLoginAt)}</dd>
            </div>
            {user.department ? (
              <div>
                <dt className="text-slate-500">Department</dt>
                <dd className="mt-0.5 font-medium text-slate-900">{user.department}</dd>
              </div>
            ) : null}
            {user.gradeSection ? (
              <div>
                <dt className="text-slate-500">Grade & Section</dt>
                <dd className="mt-0.5 font-medium text-slate-900">{user.gradeSection}</dd>
              </div>
            ) : null}
            {user.designation ? (
              <div className="col-span-2">
                <dt className="text-slate-500">Designation / Info</dt>
                <dd className="mt-0.5 font-medium text-slate-900">{user.designation}</dd>
              </div>
            ) : null}
            <div>
              <dt className="text-slate-500">Created</dt>
              <dd className="mt-0.5 font-medium text-slate-900">{formatShortDate(user.createdAt)}</dd>
            </div>
          </dl>

          {user.role === "parent" ? (
            <div>
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-slate-800">
                  Linked Children ({linkedChildren.length})
                </p>
                <Button variant="outline" size="sm" onClick={() => onManageLinks(user)}>
                  <Link2 className="h-3.5 w-3.5" />
                  Manage Links
                </Button>
              </div>
              <div className="mt-2 space-y-1.5">
                {linkedChildren.length === 0 ? (
                  <p className="text-xs text-slate-500">No linked students yet.</p>
                ) : (
                  linkedChildren.map((child) => (
                    <div
                      key={child.id}
                      className="rounded-lg border border-slate-200 px-3 py-2 text-xs"
                    >
                      <p className="font-semibold text-slate-900">{child.fullName}</p>
                      <p className="text-[11px] text-slate-500">
                        {child.gradeSection ?? "Unassigned"} · {child.employeeOrStudentId}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          ) : null}

          {user.role === "student" ? (
            <div>
              <p className="text-xs font-semibold text-slate-800">
                Linked Guardians ({linkedParents.length})
              </p>
              <div className="mt-2 space-y-1.5">
                {linkedParents.length === 0 ? (
                  <p className="text-xs text-slate-500">No guardian account linked yet.</p>
                ) : (
                  linkedParents.map((p) => (
                    <div key={p.id} className="rounded-lg border border-slate-200 px-3 py-2 text-xs">
                      <p className="font-semibold text-slate-900">{p.fullName}</p>
                      <p className="text-[11px] text-slate-500">{p.email}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          ) : null}

          {user.notes ? (
            <div>
              <p className="text-xs font-semibold text-slate-800">Notes</p>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">{user.notes}</p>
            </div>
          ) : null}

          <div>
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800">
              <Shield className="h-3.5 w-3.5 text-[#0f2942]" />
              Effective Permissions ({permissions.length})
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {permissions.map((perm) => (
                <Badge key={perm} variant="neutral">
                  {PERMISSION_LABELS[perm]}
                </Badge>
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-5 py-3.5">
          <Button variant="outline" size="sm" onClick={() => onResetCredentials(user)}>
            <KeyRound className="h-3.5 w-3.5" />
            Reset Credentials
          </Button>
          <Button size="sm" onClick={() => onEdit(user)}>
            Edit User
          </Button>
        </div>
      </div>
    </div>
  );
}
