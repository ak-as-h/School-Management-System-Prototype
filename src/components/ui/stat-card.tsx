import React from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";

export function StatCard({
  label,
  value,
  meta,
  icon,
  tone = "default",
  href,
}: {
  label: string;
  value: string | number;
  meta?: string;
  icon?: React.ReactNode;
  tone?: "default" | "success" | "warning" | "danger";
  href?: string;
}) {
  const metaTone = {
    default: "text-slate-500",
    success: "text-emerald-700",
    warning: "text-amber-700",
    danger: "text-rose-700",
  }[tone];

  const inner = (
    <>
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-medium text-slate-500">{label}</p>
        <div className="flex items-center gap-1.5">
          {href ? (
            <ArrowUpRight className="h-3.5 w-3.5 text-slate-300 transition-colors group-hover:text-[#0f2942]" />
          ) : null}
          {icon ? (
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600 transition-colors group-hover:bg-[#0f2942]/10 group-hover:text-[#0f2942]">
              {icon}
            </div>
          ) : null}
        </div>
      </div>
      <div className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">
        {value}
      </div>
      {meta ? <p className={cn("mt-1 text-xs", metaTone)}>{meta}</p> : null}
    </>
  );

  if (href) {
    return (
      <Link
        href={href}
        className="group block rounded-xl border border-slate-200 bg-white px-5 py-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-all hover:border-[#0f2942]/35 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f2942]/20"
      >
        {inner}
      </Link>
    );
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white px-5 py-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
      {inner}
    </div>
  );
}
