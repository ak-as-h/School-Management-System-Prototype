import React from "react";
import { cn } from "@/lib/utils";

export function ProgressBar({
  value,
  max = 100,
  barClassName,
  className,
}: {
  value: number;
  max?: number;
  barClassName?: string;
  className?: string;
}) {
  const pct = Math.max(0, Math.min(100, max > 0 ? (value / max) * 100 : 0));
  return (
    <div className={cn("h-2 w-full overflow-hidden rounded-full bg-slate-100", className)}>
      <div
        className={cn("h-full rounded-full bg-[#0f2942] transition-all duration-300", barClassName)}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

export function MiniBarChart({
  data,
  unit = "%",
  barColorClass = "bg-[#0f2942]",
  maxOverride = 100,
}: {
  data: { label: string; value: number }[];
  unit?: string;
  barColorClass?: string;
  maxOverride?: number;
}) {
  const max = maxOverride ?? Math.max(...data.map((d) => d.value), 1);

  return (
    <div className="flex h-36 items-end justify-between gap-2.5 pt-4">
      {data.map((item) => {
        const heightPct = Math.max(8, Math.round((item.value / max) * 100));
        return (
          <div key={item.label} className="flex flex-1 flex-col items-center gap-1.5">
            <span className="text-[11px] font-medium text-slate-600 tabular-nums">
              {item.value}
              {unit}
            </span>
            <div className="flex h-24 w-full max-w-[36px] items-end rounded-t-md bg-slate-100">
              <div
                className={cn("w-full rounded-t-md transition-all", barColorClass)}
                style={{ height: `${heightPct}%` }}
              />
            </div>
            <span className="text-[11px] text-slate-500">{item.label}</span>
          </div>
        );
      })}
    </div>
  );
}
