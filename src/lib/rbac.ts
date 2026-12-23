import { ROLE_PERMISSIONS, ROUTE_ACCESS_RULES } from "@/config/permissions";
import type {
  AgentAccessLevel,
  InternalRole,
  SchoolAgentConfig,
} from "@/types/ai-integration";
import type { UserProfile, UserRole } from "@/types/auth";
import type { Permission, RouteAccessRule } from "@/types/permissions";

export function getRolePermissions(role: UserRole): readonly Permission[] {
  return ROLE_PERMISSIONS[role] ?? [];
}

export function hasPermission(
  user: Pick<UserProfile, "role" | "status"> | null | undefined,
  permission: Permission
): boolean {
  if (!user || user.status !== "active") return false;
  return ROLE_PERMISSIONS[user.role].includes(permission);
}

export function hasAllPermissions(
  user: Pick<UserProfile, "role" | "status"> | null | undefined,
  permissions: readonly Permission[]
): boolean {
  if (permissions.length === 0) return true;
  return permissions.every((perm) => hasPermission(user, perm));
}

export function hasAnyPermission(
  user: Pick<UserProfile, "role" | "status"> | null | undefined,
  permissions: readonly Permission[]
): boolean {
  if (permissions.length === 0) return true;
  return permissions.some((perm) => hasPermission(user, perm));
}

export function getRouteAccessRule(pathname: string): RouteAccessRule | null {
  const normalized = pathname.endsWith("/") && pathname.length > 1
    ? pathname.slice(0, -1)
    : pathname;

  const matches = ROUTE_ACCESS_RULES.filter(
    (rule) => normalized === rule.pathPrefix || normalized.startsWith(`${rule.pathPrefix}/`)
  );

  if (matches.length === 0) return null;
  // Longest matching prefix takes precedence for granular sub-route policies
  return matches.sort((a, b) => b.pathPrefix.length - a.pathPrefix.length)[0];
}

export interface RouteAccessResult {
  allowed: boolean;
  reason?: "unauthenticated" | "inactive" | "role_denied" | "permission_denied";
  rule: RouteAccessRule | null;
}

export function evaluateRouteAccess(
  user: UserProfile | null | undefined,
  pathname: string
): RouteAccessResult {
  const rule = getRouteAccessRule(pathname);
  if (!rule) return { allowed: true, rule: null };

  if (!user) {
    return { allowed: false, reason: "unauthenticated", rule };
  }
  if (user.status !== "active") {
    return { allowed: false, reason: "inactive", rule };
  }
  if (!rule.allowedRoles.includes(user.role)) {
    return { allowed: false, reason: "role_denied", rule };
  }
  if (!hasAllPermissions(user, rule.requiredPermissions)) {
    return { allowed: false, reason: "permission_denied", rule };
  }

  return { allowed: true, rule };
}

/**
 * Prevents privilege escalation and accidental self-lockout.
 * Non-principals cannot assign roles; no user may modify their own role or status.
 */
export function canModifyUserRole(
  actor: UserProfile | null | undefined,
  targetUserId: string
): boolean {
  if (!actor) return false;
  if (!hasPermission(actor, "roles:assign")) return false;
  if (actor.id === targetUserId) return false;
  return true;
}

export function canToggleUserStatus(
  actor: UserProfile | null | undefined,
  targetUserId: string
): boolean {
  if (!actor) return false;
  if (!hasPermission(actor, "users:manage")) return false;
  if (actor.id === targetUserId) return false;
  return true;
}

export function isInternalRole(role: UserRole): role is InternalRole {
  return (
    role === "principal" ||
    role === "teacher" ||
    role === "office" ||
    role === "accountant"
  );
}

export function getUserAgentAccessLevel(
  user: Pick<UserProfile, "role" | "status" | "hrAuthorized"> | null | undefined,
  agent: SchoolAgentConfig
): AgentAccessLevel {
  if (!user || user.status !== "active") return "none";
  // Parents and Students strictly have NO access to any internal AI agent.
  if (!isInternalRole(user.role)) return "none";

  const policy = agent.roleAccess[user.role];
  if (!policy || policy.access === "none") return "none";

  if (policy.access === "hr_authorized_only") {
    return user.hrAuthorized === true ? "hr_authorized_only" : "none";
  }

  return policy.access;
}

export function canAccessAgent(
  user: Pick<UserProfile, "role" | "status" | "hrAuthorized"> | null | undefined,
  agent: SchoolAgentConfig
): boolean {
  return getUserAgentAccessLevel(user, agent) !== "none";
}

export function getAuthorizedAgents(
  user: Pick<UserProfile, "role" | "status" | "hrAuthorized"> | null | undefined,
  agents: SchoolAgentConfig[]
): SchoolAgentConfig[] {
  if (!user || user.status !== "active" || !isInternalRole(user.role)) return [];
  return agents.filter((agent) => canAccessAgent(user, agent));
}
