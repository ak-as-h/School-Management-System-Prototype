"use client";

import React, { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { ROLE_DEFINITIONS } from "@/config/roles";
import { useAuth } from "@/context/auth-context";
import { evaluateRouteAccess, hasAllPermissions } from "@/lib/rbac";
import type { UserRole } from "@/types/auth";
import type { Permission } from "@/types/permissions";
import { AccessDenied } from "./access-denied";

/**
 * Protects role layouts and individual pages against unauthorized access —
 * including manually entered URLs across roles (e.g. a Student opening
 * /principal/ai-agent-centre or a Teacher opening /accountant/fees).
 *
 * Phase 1 Note: This is a client-side guard structured identically to the
 * server-side middleware / API authorization layer planned for Phase 2.
 */
export function ProtectedRoute({
  allowedRoles,
  requiredPermissions = [],
  children,
}: {
  allowedRoles: readonly UserRole[];
  requiredPermissions?: readonly Permission[];
  children: React.ReactNode;
}) {
  const { hydrated, currentUser } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (!hydrated) return;
    if (!currentUser) {
      const targetLogin =
        allowedRoles.length === 1
          ? ROLE_DEFINITIONS[allowedRoles[0]].loginPath
          : "/login";
      router.replace(`${targetLogin}?next=${encodeURIComponent(pathname)}`);
    }
  }, [hydrated, currentUser, allowedRoles, pathname, router]);

  if (!hydrated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="flex items-center gap-3 rounded-lg border border-slate-200 bg-white px-5 py-3 text-sm text-slate-600 shadow-xs">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-slate-300 border-t-[#0f2942]" />
          Verifying access permissions...
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return null;
  }

  if (currentUser.status !== "active") {
    return <AccessDenied attemptedPath={pathname} reason="inactive" />;
  }

  const routeEval = evaluateRouteAccess(currentUser, pathname);
  if (!routeEval.allowed) {
    return (
      <AccessDenied
        attemptedPath={pathname}
        requiredLabel={routeEval.rule?.label}
        reason={routeEval.reason}
      />
    );
  }

  if (!allowedRoles.includes(currentUser.role)) {
    return <AccessDenied attemptedPath={pathname} reason="role_denied" />;
  }

  if (!hasAllPermissions(currentUser, requiredPermissions)) {
    return <AccessDenied attemptedPath={pathname} reason="permission_denied" />;
  }

  return <>{children}</>;
}
