"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { SEED_NOTIFICATIONS, SEED_USERS } from "@/data/seed-users";
import { authenticatePreviewUser, type AuthResult } from "@/lib/auth-adapter";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import {
  fetchCurrentSupabaseBundle,
  signInWithSupabase,
  signOutFromSupabase,
} from "@/lib/supabase/auth-service";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { listProfilesFromSupabase } from "@/lib/supabase/database";
import { canModifyUserRole, canToggleUserStatus, hasPermission } from "@/lib/rbac";
import { readStorage, removeStorage, STORAGE_KEYS, writeStorage } from "@/lib/storage";
import { getInitials } from "@/lib/utils";
import type {
  AccountStatus,
  AuthSession,
  SchoolNotification,
  UserProfile,
  UserRole,
} from "@/types/auth";

export interface CreateUserInput {
  fullName: string;
  email: string;
  phone: string;
  role: Exclude<UserRole, "principal">;
  status: AccountStatus;
  department?: string;
  designation?: string;
  gradeSection?: string;
  employeeOrStudentId?: string;
  hrAuthorized?: boolean;
  notes?: string;
}

export interface UpdateUserInput {
  fullName?: string;
  email?: string;
  phone?: string;
  role?: UserRole;
  status?: AccountStatus;
  department?: string;
  designation?: string;
  gradeSection?: string;
  hrAuthorized?: boolean;
  notes?: string;
}

interface ActionResult {
  success: boolean;
  error?: string;
  user?: UserProfile;
}

interface AuthContextValue {
  hydrated: boolean;
  session: AuthSession | null;
  currentUser: UserProfile | null;
  users: UserProfile[];
  notifications: SchoolNotification[];
  unreadNotificationCount: number;
  authMode: "frontend-preview" | "supabase";
  activeChildId: string | null;
  setActiveChildId: (studentId: string) => void;
  login: (email: string, password: string, expectedRole: UserRole) => Promise<AuthResult>;
  logout: () => Promise<void>;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  createUser: (input: CreateUserInput) => ActionResult;
  updateUser: (userId: string, input: UpdateUserInput) => ActionResult;
  toggleUserStatus: (userId: string, nextStatus: AccountStatus) => ActionResult;
  linkParentChild: (parentId: string, studentId: string) => ActionResult;
  unlinkParentChild: (parentId: string, studentId: string) => ActionResult;
  requestCredentialReset: (userId: string) => ActionResult;
  resetDemoData: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function generateId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function generateCode(role: UserRole, count: number): string {
  const prefixes: Record<UserRole, string> = {
    principal: "ADM",
    teacher: "TCH",
    office: "OFF",
    accountant: "FIN",
    parent: "PAR",
    student: "STU-2026",
  };
  return `${prefixes[role]}-${String(count + 101).padStart(3, "0")}`;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const supabaseMode = isSupabaseConfigured();
  const [hydrated, setHydrated] = useState(false);
  const [users, setUsers] = useState<UserProfile[]>(SEED_USERS);
  const [session, setSession] = useState<AuthSession | null>(null);
  const [supabaseUser, setSupabaseUser] = useState<UserProfile | null>(null);
  const [notifications, setNotifications] = useState<SchoolNotification[]>(SEED_NOTIFICATIONS);
  const [activeChildId, setActiveChildIdState] = useState<string | null>(null);

  useEffect(() => {
    const storedChildId = readStorage<string | null>(STORAGE_KEYS.ACTIVE_CHILD, null);

    if (supabaseMode) {
      let active = true;
      const supabase = createSupabaseBrowserClient();

      async function hydrateFromSupabase() {
        const bundle = await fetchCurrentSupabaseBundle();
        if (!active) return;

        if (bundle) {
          const { profile, linkedChildProfiles } = bundle;
          setSupabaseUser(profile);
          setSession({
            userId: profile.id,
            role: profile.role,
            authenticatedAt: new Date().toISOString(),
            authMode: "supabase",
          });
          if (profile.role === "parent") {
            const validChild =
              storedChildId && profile.linkedStudentIds?.includes(storedChildId)
                ? storedChildId
                : profile.linkedStudentIds?.[0] ?? null;
            setActiveChildIdState(validChild);
            setUsers((prev) => {
              const merged = [...prev];
              for (const child of linkedChildProfiles) {
                const idx = merged.findIndex((u) => u.id === child.id);
                if (idx >= 0) merged[idx] = child;
                else merged.push(child);
              }
              return merged;
            });
          }
          // Load directory best-effort for Principal/Office/Teacher views (RLS-scoped)
          listProfilesFromSupabase()
            .then((rows) => {
              if (!active || rows.length === 0) return;
              if (profile.role === "parent" && linkedChildProfiles.length > 0) {
                const merged = [...rows];
                for (const child of linkedChildProfiles) {
                  if (!merged.some((u) => u.id === child.id)) merged.push(child);
                }
                setUsers(merged);
              } else {
                setUsers(rows);
              }
            })
            .catch(() => {
              // Keep current user & linked child profiles available
            });
        } else {
          setSupabaseUser(null);
          setSession(null);
        }
        setHydrated(true);
      }

      void hydrateFromSupabase();

      const subscription = supabase?.auth.onAuthStateChange((event) => {
        if (event === "SIGNED_OUT") {
          setSupabaseUser(null);
          setSession(null);
          setActiveChildIdState(null);
          removeStorage(STORAGE_KEYS.ACTIVE_CHILD);
        }
      });

      return () => {
        active = false;
        subscription?.data.subscription.unsubscribe();
      };
    }

    const storedUsers = readStorage<UserProfile[] | null>(STORAGE_KEYS.USERS, null);
    const storedSession = readStorage<AuthSession | null>(STORAGE_KEYS.SESSION, null);
    const storedNotifications = readStorage<SchoolNotification[] | null>(
      STORAGE_KEYS.NOTIFICATIONS,
      null
    );

    const resolvedUsers =
      storedUsers && Array.isArray(storedUsers) && storedUsers.length > 0
        ? storedUsers
        : SEED_USERS;

    setUsers(resolvedUsers);
    setNotifications(
      storedNotifications && Array.isArray(storedNotifications)
        ? storedNotifications
        : SEED_NOTIFICATIONS
    );

    if (storedSession) {
      const userStillActive = resolvedUsers.find(
        (u) => u.id === storedSession.userId && u.role === storedSession.role && u.status === "active"
      );
      if (userStillActive) {
        setSession(storedSession);
        if (userStillActive.role === "parent") {
          const validChild =
            storedChildId && userStillActive.linkedStudentIds?.includes(storedChildId)
              ? storedChildId
              : userStillActive.linkedStudentIds?.[0] ?? null;
          setActiveChildIdState(validChild);
        }
      } else {
        removeStorage(STORAGE_KEYS.SESSION);
      }
    }

    setHydrated(true);
  }, [supabaseMode]);

  const currentUser = useMemo(() => {
    if (!session) return null;
    if (supabaseMode) return supabaseUser;
    return users.find((u) => u.id === session.userId) ?? null;
  }, [session, users, supabaseMode, supabaseUser]);

  const visibleNotifications = useMemo(() => {
    if (!currentUser) return [];
    return notifications.filter((n) => n.roles.includes(currentUser.role));
  }, [notifications, currentUser]);

  const unreadNotificationCount = useMemo(
    () => visibleNotifications.filter((n) => !n.read).length,
    [visibleNotifications]
  );

  const persistUsers = useCallback((nextUsers: UserProfile[]) => {
    setUsers(nextUsers);
    writeStorage(STORAGE_KEYS.USERS, nextUsers);
  }, []);

  const setActiveChildId = useCallback(
    (studentId: string) => {
      if (!currentUser || currentUser.role !== "parent") return;
      if (!currentUser.linkedStudentIds?.includes(studentId)) return;
      setActiveChildIdState(studentId);
      writeStorage(STORAGE_KEYS.ACTIVE_CHILD, studentId);
    },
    [currentUser]
  );

  const login = useCallback(
    async (
      email: string,
      password: string,
      expectedRole: UserRole
    ): Promise<AuthResult> => {
      if (supabaseMode) {
        const result = await signInWithSupabase({ email, password, expectedRole });
        if (result.success && result.session && result.user) {
          const linkedChildren = result.linkedChildProfiles ?? [];
          setSupabaseUser(result.user);
          setSession(result.session);

          if (result.user.role === "parent" && linkedChildren.length > 0) {
            setUsers((prev) => {
              const merged = [...prev];
              for (const child of linkedChildren) {
                const idx = merged.findIndex((u) => u.id === child.id);
                if (idx >= 0) merged[idx] = child;
                else merged.push(child);
              }
              return merged;
            });
          }

          listProfilesFromSupabase()
            .then((rows) => {
              if (rows.length > 0) {
                const merged = [...rows];
                for (const child of linkedChildren) {
                  if (!merged.some((u) => u.id === child.id)) merged.push(child);
                }
                setUsers(merged);
              }
            })
            .catch(() => {
              setUsers((prev) =>
                prev.some((u) => u.id === result.user!.id)
                  ? prev
                  : [result.user!, ...prev, ...linkedChildren]
              );
            });

          if (result.user.role === "parent") {
            const firstChild = result.user.linkedStudentIds?.[0] ?? null;
            setActiveChildIdState(firstChild);
            if (firstChild) writeStorage(STORAGE_KEYS.ACTIVE_CHILD, firstChild);
          } else {
            setActiveChildIdState(null);
            removeStorage(STORAGE_KEYS.ACTIVE_CHILD);
          }
        }
        return result;
      }

      const result = authenticatePreviewUser(users, { email, password, expectedRole });
      if (result.success && result.session && result.user) {
        setSession(result.session);
        writeStorage(STORAGE_KEYS.SESSION, result.session);

        const nextUsers = users.map((u) =>
          u.id === result.user!.id
            ? { ...u, lastLoginAt: new Date().toISOString() }
            : u
        );
        persistUsers(nextUsers);

        if (result.user.role === "parent") {
          const firstChild = result.user.linkedStudentIds?.[0] ?? null;
          setActiveChildIdState(firstChild);
          if (firstChild) writeStorage(STORAGE_KEYS.ACTIVE_CHILD, firstChild);
        } else {
          setActiveChildIdState(null);
          removeStorage(STORAGE_KEYS.ACTIVE_CHILD);
        }
      }
      return result;
    },
    [supabaseMode, users, persistUsers]
  );

  const logout = useCallback(async () => {
    if (supabaseMode) {
      await signOutFromSupabase();
      setSupabaseUser(null);
    }
    setSession(null);
    setActiveChildIdState(null);
    removeStorage(STORAGE_KEYS.SESSION);
    removeStorage(STORAGE_KEYS.ACTIVE_CHILD);
  }, [supabaseMode]);

  const markNotificationRead = useCallback(
    (id: string) => {
      const next = notifications.map((n) => (n.id === id ? { ...n, read: true } : n));
      setNotifications(next);
      writeStorage(STORAGE_KEYS.NOTIFICATIONS, next);
    },
    [notifications]
  );

  const markAllNotificationsRead = useCallback(() => {
    if (!currentUser) return;
    const next = notifications.map((n) =>
      n.roles.includes(currentUser.role) ? { ...n, read: true } : n
    );
    setNotifications(next);
    writeStorage(STORAGE_KEYS.NOTIFICATIONS, next);
  }, [notifications, currentUser]);

  const createUser = useCallback(
    (input: CreateUserInput): ActionResult => {
      if (!hasPermission(currentUser, "users:manage")) {
        return { success: false, error: "Unauthorized: only authorized administrators can create accounts." };
      }
      const trimmedEmail = input.email.trim().toLowerCase();
      if (!input.fullName.trim() || !trimmedEmail) {
        return { success: false, error: "Full name and email address are required." };
      }
      if (users.some((u) => u.email.toLowerCase() === trimmedEmail)) {
        return { success: false, error: "A user with this email address already exists." };
      }

      const newUser: UserProfile = {
        id: generateId("usr"),
        employeeOrStudentId: input.employeeOrStudentId?.trim() || generateCode(input.role, users.length),
        fullName: input.fullName.trim(),
        email: trimmedEmail,
        phone: input.phone.trim() || "+91 —",
        role: input.role,
        status: input.status,
        department: input.department?.trim() || undefined,
        designation: input.designation?.trim() || undefined,
        gradeSection: input.gradeSection?.trim() || undefined,
        avatarInitials: getInitials(input.fullName),
        createdAt: new Date().toISOString(),
        lastLoginAt: null,
        credentialResetRequired: true,
        linkedStudentIds: input.role === "parent" ? [] : undefined,
        linkedParentIds: input.role === "student" ? [] : undefined,
        hrAuthorized: input.role === "office" ? Boolean(input.hrAuthorized) : undefined,
        notes: input.notes?.trim() || undefined,
      };

      persistUsers([newUser, ...users]);
      return { success: true, user: newUser };
    },
    [currentUser, users, persistUsers]
  );

  const updateUser = useCallback(
    (userId: string, input: UpdateUserInput): ActionResult => {
      if (!hasPermission(currentUser, "users:manage")) {
        return { success: false, error: "Unauthorized: you do not have permission to edit users." };
      }
      const target = users.find((u) => u.id === userId);
      if (!target) return { success: false, error: "User record not found." };

      if (input.role && input.role !== target.role) {
        if (!canModifyUserRole(currentUser, userId)) {
          return {
            success: false,
            error: "Security policy: users cannot modify their own role or escalate privileges.",
          };
        }
      }

      if (input.status && input.status !== target.status) {
        if (!canToggleUserStatus(currentUser, userId)) {
          return {
            success: false,
            error: "Security policy: you cannot deactivate or alter your own active account status.",
          };
        }
      }

      if (input.email) {
        const nextEmail = input.email.trim().toLowerCase();
        if (users.some((u) => u.id !== userId && u.email.toLowerCase() === nextEmail)) {
          return { success: false, error: "Another account already uses this email address." };
        }
      }

      const nextName = input.fullName?.trim() || target.fullName;
      const updatedUser: UserProfile = {
        ...target,
        fullName: nextName,
        email: input.email?.trim().toLowerCase() || target.email,
        phone: input.phone?.trim() ?? target.phone,
        role: input.role ?? target.role,
        status: input.status ?? target.status,
        department: input.department !== undefined ? input.department.trim() || undefined : target.department,
        designation: input.designation !== undefined ? input.designation.trim() || undefined : target.designation,
        gradeSection: input.gradeSection !== undefined ? input.gradeSection.trim() || undefined : target.gradeSection,
        hrAuthorized:
          input.hrAuthorized !== undefined
            ? (input.role ?? target.role) === "office"
              ? input.hrAuthorized
              : undefined
            : target.hrAuthorized,
        notes: input.notes !== undefined ? input.notes.trim() || undefined : target.notes,
        avatarInitials: getInitials(nextName),
      };

      const nextUsers = users.map((u) => (u.id === userId ? updatedUser : u));
      persistUsers(nextUsers);
      return { success: true, user: updatedUser };
    },
    [currentUser, users, persistUsers]
  );

  const toggleUserStatus = useCallback(
    (userId: string, nextStatus: AccountStatus): ActionResult => {
      if (!canToggleUserStatus(currentUser, userId)) {
        return {
          success: false,
          error: "Unauthorized or restricted: you cannot alter your own account status.",
        };
      }
      return updateUser(userId, { status: nextStatus });
    },
    [currentUser, updateUser]
  );

  const linkParentChild = useCallback(
    (parentId: string, studentId: string): ActionResult => {
      if (!hasPermission(currentUser, "users:manage")) {
        return { success: false, error: "Unauthorized: only administrators can manage parent-child links." };
      }
      const parent = users.find((u) => u.id === parentId && u.role === "parent");
      const student = users.find((u) => u.id === studentId && u.role === "student");
      if (!parent || !student) {
        return { success: false, error: "Both a valid parent account and student account are required." };
      }

      const nextUsers = users.map((u) => {
        if (u.id === parentId) {
          const existing = u.linkedStudentIds ?? [];
          if (existing.includes(studentId)) return u;
          return { ...u, linkedStudentIds: [...existing, studentId] };
        }
        if (u.id === studentId) {
          const existing = u.linkedParentIds ?? [];
          if (existing.includes(parentId)) return u;
          return { ...u, linkedParentIds: [...existing, parentId] };
        }
        return u;
      });
      persistUsers(nextUsers);
      return { success: true };
    },
    [currentUser, users, persistUsers]
  );

  const unlinkParentChild = useCallback(
    (parentId: string, studentId: string): ActionResult => {
      if (!hasPermission(currentUser, "users:manage")) {
        return { success: false, error: "Unauthorized: only administrators can modify parent-child links." };
      }
      const nextUsers = users.map((u) => {
        if (u.id === parentId) {
          return {
            ...u,
            linkedStudentIds: (u.linkedStudentIds ?? []).filter((id) => id !== studentId),
          };
        }
        if (u.id === studentId) {
          return {
            ...u,
            linkedParentIds: (u.linkedParentIds ?? []).filter((id) => id !== parentId),
          };
        }
        return u;
      });
      persistUsers(nextUsers);
      return { success: true };
    },
    [currentUser, users, persistUsers]
  );

  const requestCredentialReset = useCallback(
    (userId: string): ActionResult => {
      if (!hasPermission(currentUser, "users:manage")) {
        return { success: false, error: "Unauthorized: credential reset requires administrator privileges." };
      }
      const target = users.find((u) => u.id === userId);
      if (!target) return { success: false, error: "User record not found." };

      const nextUsers = users.map((u) =>
        u.id === userId
          ? {
              ...u,
              credentialResetRequired: true,
              credentialResetRequestedAt: new Date().toISOString(),
            }
          : u
      );
      persistUsers(nextUsers);
      return { success: true };
    },
    [currentUser, users, persistUsers]
  );

  const resetDemoData = useCallback(() => {
    persistUsers(SEED_USERS);
    setNotifications(SEED_NOTIFICATIONS);
    writeStorage(STORAGE_KEYS.NOTIFICATIONS, SEED_NOTIFICATIONS);
  }, [persistUsers]);

  const value = useMemo<AuthContextValue>(
    () => ({
      hydrated,
      session,
      currentUser,
      users,
      notifications: visibleNotifications,
      unreadNotificationCount,
      authMode: supabaseMode ? "supabase" : "frontend-preview",
      activeChildId,
      setActiveChildId,
      login,
      logout,
      markNotificationRead,
      markAllNotificationsRead,
      createUser,
      updateUser,
      toggleUserStatus,
      linkParentChild,
      unlinkParentChild,
      requestCredentialReset,
      resetDemoData,
    }),
    [
      hydrated,
      session,
      currentUser,
      users,
      visibleNotifications,
      unreadNotificationCount,
      supabaseMode,
      activeChildId,
      setActiveChildId,
      login,
      logout,
      markNotificationRead,
      markAllNotificationsRead,
      createUser,
      updateUser,
      toggleUserStatus,
      linkParentChild,
      unlinkParentChild,
      requestCredentialReset,
      resetDemoData,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider.");
  }
  return ctx;
}
