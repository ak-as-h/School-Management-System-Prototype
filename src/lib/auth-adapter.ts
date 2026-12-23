import type { AuthSession, UserProfile, UserRole } from "@/types/auth";

export interface AuthCredentials {
  email: string;
  password: string;
  expectedRole: UserRole;
}

export interface AuthResult {
  success: boolean;
  session?: AuthSession;
  user?: UserProfile;
  error?: string;
}

/**
 * Phase 1 Frontend Auth Adapter Boundary.
 *
 * IMPORTANT: This module intentionally does NOT perform real backend
 * authentication, password hashing, or session issuance. In Phase 2, replace
 * this implementation with server-verified HTTP-only session cookies / JWTs
 * and backend RBAC enforcement without altering consumer components.
 */
export function authenticatePreviewUser(
  users: UserProfile[],
  credentials: AuthCredentials
): AuthResult {
  const email = credentials.email.trim().toLowerCase();
  const password = credentials.password.trim();

  if (!email) {
    return { success: false, error: "Please enter your school email address." };
  }
  if (!password) {
    return { success: false, error: "Please enter your password." };
  }

  const matched = users.find((u) => u.email.toLowerCase() === email);
  if (!matched) {
    return {
      success: false,
      error: "No account matches that email address in the Phase 1 directory.",
    };
  }

  if (matched.role !== credentials.expectedRole) {
    return {
      success: false,
      error: `This account is not authorized for the ${credentials.expectedRole} portal. Please use your assigned role login page.`,
    };
  }

  if (matched.status !== "active") {
    return {
      success: false,
      error:
        matched.status === "inactive"
          ? "This account has been deactivated by the Principal. Contact school administration."
          : "This account is pending activation. Please contact the Principal's office.",
    };
  }

  // Phase 1 preview accepts any non-empty demo password to inspect each role UI.
  const session: AuthSession = {
    userId: matched.id,
    role: matched.role,
    authenticatedAt: new Date().toISOString(),
    authMode: "frontend-preview",
  };

  return { success: true, session, user: matched };
}
