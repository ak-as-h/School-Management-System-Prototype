"use client";

import React, { useState } from "react";
import { Header } from "./header";
import { Sidebar } from "./sidebar";

export function AppShell({ children }: { children: React.ReactNode }) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  return (
    <div className="flex min-h-screen w-full overflow-x-clip bg-slate-50">
      <Sidebar
        mobileOpen={mobileNavOpen}
        onCloseMobile={() => setMobileNavOpen(false)}
      />
      <div className="flex min-w-0 flex-1 flex-col transition-all duration-[280ms] ease-in-out motion-reduce:transition-none">
        <Header onOpenMobileNav={() => setMobileNavOpen(true)} />
        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
        <footer className="border-t border-slate-200 bg-white px-4 py-3 sm:px-6 lg:px-8">
          <div className="mx-auto flex max-w-[1440px] flex-col justify-between gap-1 text-[11px] text-slate-500 sm:flex-row">
            <span>Oakridge International School · School Management System</span>
            <span>
              Phase 6 Preview — Admissions & Front Desk active (local preview storage); external AI framework, WhatsApp templates & DB pending.
            </span>
          </div>
        </footer>
      </div>
    </div>
  );
}
