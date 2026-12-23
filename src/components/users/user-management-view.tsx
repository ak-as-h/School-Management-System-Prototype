"use client";

import React, { useMemo, useState } from "react";
import {
  Eye,
  KeyRound,
  Link2,
  Pencil,
  RotateCcw,
  Search,
  UserCheck,
  UserPlus,
  UserX,
} from "lucide-react";
import { ROLE_DEFINITIONS } from "@/config/roles";
import { useAuth } from "@/context/auth-context";
import { canToggleUserStatus } from "@/lib/rbac";
import { ALL_ROLES, type AccountStatus, type UserProfile, type UserRole } from "@/types/auth";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { StatCard } from "@/components/ui/stat-card";
import { UserFormModal } from "./user-form-modal";
import { UserDetailDrawer } from "./user-detail-drawer";
import { ParentChildLinkModal } from "./parent-child-link-modal";
import { CredentialResetModal } from "./credential-reset-modal";

export function UserManagementView() {
  const { currentUser, users, toggleUserStatus, resetDemoData } = useAuth();
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<"all" | UserRole>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | AccountStatus>("all");

  const [formOpen, setFormOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserProfile | null>(null);
  const [detailUserId, setDetailUserId] = useState<string | null>(null);
  const [linkTarget, setLinkTarget] = useState<UserProfile | null>(null);
  const [resetTarget, setResetTarget] = useState<UserProfile | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const filteredUsers = useMemo(() => {
    const q = query.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== "all" && u.role !== roleFilter) return false;
      if (statusFilter !== "all" && u.status !== statusFilter) return false;
      if (!q) return true;
      return (
        u.fullName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.employeeOrStudentId.toLowerCase().includes(q)
      );
    });
  }, [users, query, roleFilter, statusFilter]);

  const counts = useMemo(() => {
    return {
      total: users.length,
      active: users.filter((u) => u.status === "active").length,
      pending: users.filter((u) => u.status === "pending").length,
      inactive: users.filter((u) => u.status === "inactive").length,
    };
  }, [users]);

  const handleToggleStatus = (u: UserProfile) => {
    const nextStatus: AccountStatus = u.status === "active" ? "inactive" : "active";
    const res = toggleUserStatus(u.id, nextStatus);
    if (!res.success) {
      notify(res.error ?? "Unable to update account status.");
      return;
    }
    notify(`${u.fullName} marked as ${nextStatus}.`);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-medium text-slate-500">
            Principal Governance · Centralized Accounts & Relationships
          </p>
          <h1 className="mt-0.5 text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">
            User & Role Management
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              resetDemoData();
              notify("Preview user directory restored to initial seed data.");
            }}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Preview Data
          </Button>
          <Button
            size="sm"
            onClick={() => {
              setEditingUser(null);
              setFormOpen(true);
            }}
          >
            <UserPlus className="h-4 w-4" />
            Create User
          </Button>
        </div>
      </div>

      {toast ? (
        <div className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs font-medium text-slate-800 shadow-xs">
          {toast}
        </div>
      ) : null}

      {/* Summary Metrics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total Accounts" value={counts.total} meta="Across all 6 roles" />
        <StatCard label="Active" value={counts.active} meta="Authorized to sign in" tone="success" />
        <StatCard label="Pending Verification" value={counts.pending} meta="Awaiting onboarding" tone="warning" />
        <StatCard label="Inactive" value={counts.inactive} meta="Access suspended" tone="danger" />
      </div>

      {/* Filters & Table */}
      <Card>
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 md:flex-row md:items-center md:justify-between">
          <div className="relative flex-1 md:max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name, email, or ID..."
              className="h-9 w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-xs focus:border-[#0f2942] focus:outline-none focus:ring-2 focus:ring-[#0f2942]/15"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <select
              aria-label="Filter by role"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value as "all" | UserRole)}
              className="h-9 rounded-lg border border-slate-300 bg-white px-3 text-xs focus:border-[#0f2942] focus:outline-none"
            >
              <option value="all">All Roles</option>
              {ALL_ROLES.map((r) => (
                <option key={r} value={r}>
                  {ROLE_DEFINITIONS[r].shortLabel}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as "all" | AccountStatus)}
              className="h-9 rounded-lg border border-slate-300 bg-white px-3 text-xs focus:border-[#0f2942] focus:outline-none"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active</option>
              <option value="pending">Pending</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3">User</th>
                <th className="px-5 py-3">Role</th>
                <th className="px-5 py-3">Details / Links</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center text-xs text-slate-500">
                    No accounts match your current search or filter criteria.
                  </td>
                </tr>
              ) : (
                filteredUsers.map((u) => {
                  const roleDef = ROLE_DEFINITIONS[u.role];
                  const canToggle = canToggleUserStatus(currentUser, u.id);
                  const linkedCount =
                    u.role === "parent"
                      ? u.linkedStudentIds?.length ?? 0
                      : u.role === "student"
                      ? u.linkedParentIds?.length ?? 0
                      : 0;

                  return (
                    <tr key={u.id} className="hover:bg-slate-50/60">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-slate-100 text-xs font-semibold text-slate-700">
                            {u.avatarInitials}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <p className="truncate text-xs font-semibold text-slate-900">
                                {u.fullName}
                              </p>
                              {u.id === currentUser?.id ? (
                                <Badge variant="neutral">You</Badge>
                              ) : null}
                            </div>
                            <p className="truncate text-[11px] text-slate-500">
                              {u.email} · <span className="font-mono">{u.employeeOrStudentId}</span>
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5">
                        <Badge variant={u.role === "principal" ? "navy" : "neutral"}>
                          {roleDef.shortLabel}
                        </Badge>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-600">
                        {u.role === "parent" ? (
                          <button
                            type="button"
                            onClick={() => setLinkTarget(u)}
                            className="inline-flex items-center gap-1 font-medium text-[#0f2942] hover:underline cursor-pointer"
                          >
                            <Link2 className="h-3.5 w-3.5" />
                            {linkedCount} linked {linkedCount === 1 ? "child" : "children"}
                          </button>
                        ) : u.role === "student" ? (
                          <span>
                            {u.gradeSection ?? "Unassigned"} · {linkedCount} guardian
                            {linkedCount === 1 ? "" : "s"}
                          </span>
                        ) : (
                          <span>{u.department ?? u.designation ?? "—"}</span>
                        )}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge
                            variant={
                              u.status === "active"
                                ? "success"
                                : u.status === "pending"
                                ? "warning"
                                : "danger"
                            }
                          >
                            {u.status}
                          </Badge>
                          {u.credentialResetRequired ? (
                            <Badge variant="warning">Reset req.</Badge>
                          ) : null}
                        </div>
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            title="View details"
                            onClick={() => setDetailUserId(u.id)}
                            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            title="Edit user"
                            onClick={() => {
                              setEditingUser(u);
                              setFormOpen(true);
                            }}
                            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            title="Reset credentials"
                            onClick={() => setResetTarget(u)}
                            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                          >
                            <KeyRound className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            disabled={!canToggle}
                            title={
                              !canToggle
                                ? "Cannot modify your own active status"
                                : u.status === "active"
                                ? "Deactivate account"
                                : "Activate account"
                            }
                            onClick={() => handleToggleStatus(u)}
                            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-35 cursor-pointer"
                          >
                            {u.status === "active" ? (
                              <UserX className="h-4 w-4 text-rose-600" />
                            ) : (
                              <UserCheck className="h-4 w-4 text-emerald-600" />
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        <div className="border-t border-slate-100 px-5 py-3 text-[11px] text-slate-500">
          Phase 1 Notice: Account edits and parent-child links are stored in browser-local preview state. Self-role modification and self-deactivation are strictly blocked.
        </div>
      </Card>

      <UserFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        editingUser={editingUser}
      />
      <UserDetailDrawer
        userId={detailUserId}
        onClose={() => setDetailUserId(null)}
        onEdit={(u) => {
          setDetailUserId(null);
          setEditingUser(u);
          setFormOpen(true);
        }}
        onManageLinks={(u) => setLinkTarget(u)}
        onResetCredentials={(u) => setResetTarget(u)}
      />
      <ParentChildLinkModal
        open={Boolean(linkTarget)}
        onClose={() => setLinkTarget(null)}
        parentUser={linkTarget}
      />
      <CredentialResetModal
        open={Boolean(resetTarget)}
        onClose={() => setResetTarget(null)}
        targetUser={resetTarget}
      />
    </div>
  );
}
