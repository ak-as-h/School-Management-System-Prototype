"use client";

import React from "react";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { AppShell } from "@/components/layout/app-shell";
import type { UserRole } from "@/types/auth";

export function RoleLayoutShell({
  role,
  children,
}: {
  role: UserRole;
  children: React.ReactNode;
}) {
  return (
    <ProtectedRoute allowedRoles={[role]}>
      <AppShell>{children}</AppShell>
    </ProtectedRoute>
  );
}
