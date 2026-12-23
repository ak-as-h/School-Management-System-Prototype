"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, LogOut, Shield, UserCheck } from "lucide-react";
import { PERMISSION_LABELS } from "@/config/permissions";
import { ROLE_DEFINITIONS } from "@/config/roles";
import { useAuth } from "@/context/auth-context";
import { getRolePermissions } from "@/lib/rbac";
import { Modal } from "@/components/ui/modal";
import { Badge } from "@/components/ui/badge";
import { formatShortDate } from "@/lib/utils";

export function ProfileMenu() {
  const { currentUser, logout } = useAuth();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    window.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  if (!currentUser) return null;

  const roleDef = ROLE_DEFINITIONS[currentUser.role];
  const permissions = getRolePermissions(currentUser.role);

  const handleLogout = () => {
    const loginPath = roleDef.loginPath;
    setOpen(false);
    logout();
    router.replace(loginPath);
  };

  return (
    <>
      <div ref={menuRef} className="relative">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-label="Open profile menu"
          className="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-left transition-colors hover:bg-slate-50 cursor-pointer"
        >
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#0f2942] text-xs font-semibold text-white">
            {currentUser.avatarInitials}
          </div>
          <div className="hidden min-w-0 sm:block">
            <p className="max-w-[140px] truncate text-xs font-semibold text-slate-900">
              {currentUser.fullName}
            </p>
            <p className="max-w-[140px] truncate text-[11px] text-slate-500">
              {roleDef.shortLabel}
            </p>
          </div>
          <ChevronDown className="hidden h-3.5 w-3.5 text-slate-400 sm:block" />
        </button>

        {open ? (
          <div className="absolute right-0 z-40 mt-2 w-64 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg">
            <div className="border-b border-slate-100 px-4 py-3">
              <p className="truncate text-sm font-semibold text-slate-900">
                {currentUser.fullName}
              </p>
              <p className="truncate text-xs text-slate-500">{currentUser.email}</p>
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <Badge variant="navy">{roleDef.shortLabel}</Badge>
                <Badge variant="success">{currentUser.status}</Badge>
              </div>
            </div>
            <div className="p-1.5">
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  setAccountModalOpen(true);
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <UserCheck className="h-4 w-4 text-slate-500" />
                Account & Role Details
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-rose-700 hover:bg-rose-50 cursor-pointer"
              >
                <LogOut className="h-4 w-4 text-rose-600" />
                Sign Out
              </button>
            </div>
          </div>
        ) : null}
      </div>

      <Modal
        open={accountModalOpen}
        onClose={() => setAccountModalOpen(false)}
        title="Account & Access Summary"
        subtitle="Phase 1 client-side role preview — server-enforced auth connects in Phase 2."
        size="md"
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs">
            <div>
              <p className="text-slate-500">Account ID</p>
              <p className="mt-0.5 font-medium text-slate-900">
                {currentUser.employeeOrStudentId}
              </p>
            </div>
            <div>
              <p className="text-slate-500">Assigned Role</p>
              <p className="mt-0.5 font-medium text-slate-900">{roleDef.label}</p>
            </div>
            <div>
              <p className="text-slate-500">Email</p>
              <p className="mt-0.5 truncate font-medium text-slate-900">{currentUser.email}</p>
            </div>
            <div>
              <p className="text-slate-500">Last Sign-in</p>
              <p className="mt-0.5 font-medium text-slate-900">
                {formatShortDate(currentUser.lastLoginAt)}
              </p>
            </div>
          </div>

          <div>
            <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-slate-800">
              <Shield className="h-3.5 w-3.5 text-[#0f2942]" />
              Authorized Permissions ({permissions.length})
            </div>
            <div className="flex flex-wrap gap-1.5">
              {permissions.map((perm) => (
                <Badge key={perm} variant="neutral">
                  {PERMISSION_LABELS[perm]}
                </Badge>
              ))}
            </div>
          </div>
          <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-800">
            Users cannot modify their own roles or permissions. Contact the Principal for role updates.
          </p>
        </div>
      </Modal>
    </>
  );
}
