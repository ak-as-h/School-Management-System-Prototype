/**
 * Versioned localStorage wrapper for Phase 1 frontend preview state.
 * Keeps keys minimal and fails safely in SSR or restricted storage contexts.
 */
export const STORAGE_KEYS = {
  SESSION: "oakridge_sms_v1_session",
  USERS: "oakridge_sms_v1_users",
  NOTIFICATIONS: "oakridge_sms_v1_notifications",
  ACTIVE_CHILD: "oakridge_sms_v1_parent_active_child",
} as const;

export function readStorage<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function writeStorage<T>(key: string, value: T): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota / privacy mode failures gracefully in preview mode
  }
}

export function removeStorage(key: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Ignore
  }
}
