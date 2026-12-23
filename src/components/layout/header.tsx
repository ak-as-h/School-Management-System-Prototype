"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight, Menu } from "lucide-react";
import { ROLE_NAVIGATION } from "@/config/navigation";
import { ROLE_DEFINITIONS } from "@/config/roles";
import { useAuth } from "@/context/auth-context";
import { NotificationsPopover } from "./notifications-popover";
import { ProfileMenu } from "./profile-menu";

export function Header({ onOpenMobileNav }: { onOpenMobileNav: () => void }) {
  const { currentUser } = useAuth();
  const pathname = usePathname();

  if (!currentUser) return null;

  const roleDef = ROLE_DEFINITIONS[currentUser.role];
  const navItems = ROLE_NAVIGATION[currentUser.role] ?? [];
  const activeNav = navItems.find(
    (item) =>
      pathname === item.href ||
      (item.href !== roleDef.dashboardPath && pathname.startsWith(`${item.href}/`))
  );
  const isDashboard = !activeNav || activeNav.id === "dashboard";

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileNav}
          aria-label="Open navigation menu"
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 lg:hidden cursor-pointer"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div className="min-w-0">
          <nav
            aria-label="Breadcrumb"
            className="hidden items-center gap-1 text-[11px] font-medium text-slate-500 sm:flex"
          >
            <Link
              href={roleDef.dashboardPath}
              className="hover:text-slate-900 transition-colors"
            >
              {roleDef.shortLabel} Portal
            </Link>
            {!isDashboard && activeNav?.section ? (
              <>
                <ChevronRight className="h-3 w-3 text-slate-400" />
                <span>{activeNav.section}</span>
              </>
            ) : null}
            {!isDashboard && activeNav ? (
              <>
                <ChevronRight className="h-3 w-3 text-slate-400" />
                <span className="text-slate-700">{activeNav.label}</span>
              </>
            ) : null}
          </nav>
          <h1 className="truncate text-sm font-semibold text-slate-900 sm:text-base">
            {activeNav?.label ?? "Dashboard"}
          </h1>
        </div>
      </div>

      {/* Top-right intentionally kept minimal: Notifications & Profile menu only */}
      <div className="flex items-center gap-2.5 sm:gap-3">
        <NotificationsPopover />
        <ProfileMenu />
      </div>
    </header>
  );
}
