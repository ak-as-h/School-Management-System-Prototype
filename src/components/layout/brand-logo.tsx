import React from "react";
import { GraduationCap } from "lucide-react";
import { cn } from "@/lib/utils";

export function BrandLogo({
  compact = false,
  dark = false,
}: {
  compact?: boolean;
  dark?: boolean;
}) {
  return (
    <div className="flex items-center gap-2.5">
      <div
        className={cn(
          "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border",
          dark
            ? "border-white/15 bg-white/10 text-white"
            : "border-[#0f2942] bg-[#0f2942] text-white"
        )}
      >
        <GraduationCap className="h-5 w-5" />
      </div>
      {!compact ? (
        <div className="min-w-0 leading-tight">
          <p
            className={cn(
              "truncate text-sm font-semibold tracking-tight",
              dark ? "text-white" : "text-slate-900"
            )}
          >
            Oakridge School
          </p>
          <p
            className={cn(
              "truncate text-[11px]",
              dark ? "text-slate-300" : "text-slate-500"
            )}
          >
            Management System
          </p>
        </div>
      ) : null}
    </div>
  );
}
