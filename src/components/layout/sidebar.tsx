"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  AlertCircle,
  Award,
  BadgeCheck,
  BarChart3,
  BookOpen,
  Briefcase,
  CalendarCheck,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  Clock,
  ConciergeBell,
  Cpu,
  CreditCard,
  FileSpreadsheet,
  FileText,
  FolderKanban,
  GraduationCap,
  IndianRupee,
  LayoutDashboard,
  Library,
  Megaphone,
  MessageSquare,
  Plug,
  Receipt,
  School,
  ScrollText,
  Settings,
  ShieldCheck,
  TrendingUp,
  UserCircle,
  UserPlus,
  Users,
  Wallet,
  Workflow,
  X,
} from "lucide-react";
import { ROLE_NAVIGATION, type NavItemConfig } from "@/config/navigation";
import { ROLE_DEFINITIONS } from "@/config/roles";
import { useAuth } from "@/context/auth-context";
import { hasAllPermissions } from "@/lib/rbac";
import { cn } from "@/lib/utils";
import { BrandLogo } from "./brand-logo";

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  AlertCircle,
  Award,
  BadgeCheck,
  BarChart3,
  BookOpen,
  Briefcase,
  CalendarCheck,
  CheckSquare,
  ClipboardList,
  Clock,
  ConciergeBell,
  Cpu,
  CreditCard,
  FileSpreadsheet,
  FileText,
  FolderKanban,
  GraduationCap,
  IndianRupee,
  LayoutDashboard,
  Library,
  Megaphone,
  MessageSquare,
  Plug,
  Receipt,
  School,
  ScrollText,
  Settings,
  ShieldCheck,
  TrendingUp,
  UserCircle,
  UserPlus,
  Users,
  Wallet,
  Workflow,
};

function groupBySection(items: NavItemConfig[]) {
  const groups: { section: string; items: NavItemConfig[] }[] = [];
  for (const item of items) {
    const key = item.section ?? "Menu";
    const existing = groups.find((g) => g.section === key);
    if (existing) {
      existing.items.push(item);
    } else {
      groups.push({ section: key, items: [item] });
    }
  }
  return groups;
}

export function Sidebar({
  mobileOpen,
  onCloseMobile,
}: {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}) {
  const { currentUser } = useAuth();
  const pathname = usePathname();
  const [isExpanded, setIsExpanded] = useState(false);
  const [collapsedSections, setCollapsedSections] = useState<Record<string, boolean>>({});

  // Auto-collapse after navigation and ensure active section stays expanded
  useEffect(() => {
    setIsExpanded(false);

    if (!currentUser) return;
    const roleDef = ROLE_DEFINITIONS[currentUser.role];
    const items = ROLE_NAVIGATION[currentUser.role] ?? [];
    const activeItem = items.find(
      (item) =>
        pathname === item.href ||
        (item.href !== roleDef.dashboardPath && pathname.startsWith(`${item.href}/`))
    );
    if (activeItem?.section) {
      setCollapsedSections((prev) =>
        prev[activeItem.section!] ? { ...prev, [activeItem.section!]: false } : prev
      );
    }
  }, [pathname, currentUser]);

  if (!currentUser) return null;

  const roleDef = ROLE_DEFINITIONS[currentUser.role];
  const rawItems = ROLE_NAVIGATION[currentUser.role] ?? [];
  const authorizedItems = rawItems.filter((item) =>
    hasAllPermissions(currentUser, item.requiredPermissions ?? [])
  );
  const groups = groupBySection(authorizedItems);

  const toggleSection = (section: string) => {
    setCollapsedSections((prev) => ({ ...prev, [section]: !prev[section] }));
  };

  const handleNavClick = () => {
    setIsExpanded(false);
    onCloseMobile();
  };

  const renderSidebarBody = (isMobile: boolean) => {
    const expanded = isMobile || isExpanded;

    return (
      <div className="flex h-full flex-col overflow-hidden bg-[#0f2942] text-slate-200">
        {/* Top brand bar — crest stays anchored cleanly at left with smooth text reveal */}
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-white/10 px-[18px]">
          <Link
            href={roleDef.dashboardPath}
            onClick={handleNavClick}
            aria-label="Oakridge School Dashboard"
            className="flex min-w-0 items-center"
          >
            <div className="flex items-center">
              <BrandLogo dark compact />
              <div
                className={cn(
                  "overflow-hidden whitespace-nowrap leading-tight transition-all duration-[260ms] ease-in-out motion-reduce:transition-none",
                  expanded
                    ? "ml-2.5 max-w-[160px] opacity-100"
                    : "ml-0 max-w-0 opacity-0 pointer-events-none"
                )}
                aria-hidden={!expanded}
              >
                <p className="text-sm font-semibold tracking-tight text-white">
                  Oakridge School
                </p>
                <p className="text-[11px] text-slate-300">Management System</p>
              </div>
            </div>
          </Link>

          {isMobile ? (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation"
              className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          ) : null}
        </div>

        {/* Active role chip — fades smoothly without jumping icons */}
        <div
          className={cn(
            "shrink-0 overflow-hidden border-white/10 px-4 transition-all duration-[260ms] ease-in-out motion-reduce:transition-none",
            expanded ? "max-h-16 border-b py-2.5 opacity-100" : "max-h-0 border-b-0 py-0 opacity-0"
          )}
          aria-hidden={!expanded}
        >
          <p className="whitespace-nowrap text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Active Portal
          </p>
          <p className="mt-0.5 truncate whitespace-nowrap text-xs font-medium text-white">
            {roleDef.label}
          </p>
        </div>

        {/* Expandable grouped navigation links */}
        <nav
          aria-label="Primary navigation"
          className="sidebar-nav-scroll flex-1 overflow-y-auto overflow-x-hidden px-3 py-3 space-y-3"
        >
          {groups.map((group) => {
            const isOverview = group.section === "Overview";
            const sectionOpen = isOverview || !collapsedSections[group.section];
            // When collapsed, keep all icons reachable so no authorized icon disappears
            const showItems = !expanded || sectionOpen;

            return (
              <div key={group.section}>
                <div className="mb-1 flex h-6 items-center">
                  {expanded ? (
                    isOverview ? (
                      <p className="whitespace-nowrap px-2.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                        {group.section}
                      </p>
                    ) : (
                      <button
                        type="button"
                        onClick={() => toggleSection(group.section)}
                        aria-expanded={sectionOpen}
                        className="flex w-full items-center justify-between whitespace-nowrap rounded-md px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400 transition-colors hover:bg-white/5 hover:text-slate-200 cursor-pointer"
                      >
                        <span>{group.section}</span>
                        {sectionOpen ? (
                          <ChevronDown className="h-3 w-3 shrink-0" />
                        ) : (
                          <ChevronRight className="h-3 w-3 shrink-0" />
                        )}
                      </button>
                    )
                  ) : (
                    <div className="mx-2 w-full border-t border-white/10" />
                  )}
                </div>

                {showItems ? (
                  <ul className="space-y-0.5">
                    {group.items.map((item) => {
                      const Icon = ICON_MAP[item.icon] ?? LayoutDashboard;
                      const active =
                        pathname === item.href ||
                        (item.href !== roleDef.dashboardPath &&
                          pathname.startsWith(`${item.href}/`));

                      return (
                        <li key={item.id}>
                          <Link
                            href={item.href}
                            onClick={handleNavClick}
                            title={!expanded ? item.label : undefined}
                            aria-label={item.label}
                            className={cn(
                              "group flex h-9 items-center rounded-lg pl-4 text-[13px] font-medium transition-colors",
                              expanded ? "pr-2.5" : "pr-4",
                              active
                                ? "bg-white/15 text-white"
                                : "text-slate-300 hover:bg-white/10 hover:text-white"
                            )}
                          >
                            <Icon
                              className={cn(
                                "h-4 w-4 shrink-0",
                                active
                                  ? "text-teal-300"
                                  : "text-slate-400 group-hover:text-white"
                              )}
                            />
                            <span
                              className={cn(
                                "flex min-w-0 flex-1 items-center gap-1.5 overflow-hidden whitespace-nowrap transition-all duration-[260ms] ease-in-out motion-reduce:transition-none",
                                expanded
                                  ? "ml-2.5 max-w-[190px] opacity-100"
                                  : "ml-0 max-w-0 opacity-0 pointer-events-none"
                              )}
                              aria-hidden={!expanded}
                            >
                              <span className="min-w-0 flex-1 truncate">{item.label}</span>
                              {item.badge ? (
                                <span className="shrink-0 rounded bg-white/10 px-1 py-0.5 text-[9px] font-medium uppercase tracking-tight text-slate-300">
                                  {item.badge}
                                </span>
                              ) : null}
                            </span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                ) : null}
              </div>
            );
          })}
        </nav>
      </div>
    );
  };

  return (
    <>
      {/* Desktop: collapsed 72px by default, smoothly expands to 250px on hover only */}
      <aside
        onMouseEnter={() => setIsExpanded(true)}
        onMouseLeave={() => setIsExpanded(false)}
        data-state={isExpanded ? "expanded" : "collapsed"}
        aria-label="Sidebar navigation"
        className={cn(
          "hidden shrink-0 transition-[width] duration-[280ms] ease-in-out motion-reduce:transition-none lg:block",
          isExpanded ? "w-[250px]" : "w-[72px]"
        )}
      >
        <div className="sticky top-0 h-screen">{renderSidebarBody(false)}</div>
      </aside>

      {/* Mobile: full slide-over drawer, no hover required */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/50"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 h-full w-72 max-w-[85vw] shadow-xl">
            {renderSidebarBody(true)}
          </aside>
        </div>
      ) : null}
    </>
  );
}
