"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft, ShieldAlert } from "lucide-react";
import { ROLE_DEFINITIONS } from "@/config/roles";
import { useAuth } from "@/context/auth-context";
import { Button } from "@/components/ui/button";

export function AccessDenied({
  attemptedPath,
  requiredLabel,
  reason = "role_denied",
}: {
  attemptedPath: string;
  requiredLabel?: string;
  reason?: "unauthenticated" | "inactive" | "role_denied" | "permission_denied";
}) {
  const { currentUser } = useAuth();
  const returnPath = currentUser
    ? ROLE_DEFINITIONS[currentUser.role].dashboardPath
    : "/login";

  return (
    <div className="flex min-h-[70vh] items-center justify-center px-4 py-12">
      <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-rose-50 text-rose-700 border border-rose-200">
          <ShieldAlert className="h-6 w-6" />
        </div>

        <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-rose-700">
          403 · Access Restricted
        </p>
        <h1 className="mt-1.5 text-xl font-semibold text-slate-900">
          You do not have permission to view this page
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          {reason === "inactive"
            ? "Your account is currently inactive. Please contact the Principal's office."
            : reason === "permission_denied"
            ? `Your assigned role lacks the required permission to access ${requiredLabel ?? "this module"}.`
            : `Your current role (${currentUser ? ROLE_DEFINITIONS[currentUser.role].label : "Guest"}) is not authorized for ${requiredLabel ?? attemptedPath}.`}
        </p>

        <div className="mt-5 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-left text-xs text-slate-600">
          <p className="font-medium text-slate-800">Requested path</p>
          <p className="mt-0.5 font-mono text-[11px] text-slate-500 break-all">
            {attemptedPath}
          </p>
          <p className="mt-2 text-[11px] text-slate-500">
            Access enforcement checks role and permission policies directly on the route, not only in the sidebar menu. Server-side enforcement will mirror these policies in Phase 2.
          </p>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Link href={returnPath}>
            <Button>
              <ArrowLeft className="h-4 w-4" />
              {currentUser ? "Return to My Dashboard" : "Go to Login Portal"}
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
