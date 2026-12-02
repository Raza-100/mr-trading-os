import React from "react";
import type { LucideIcon } from "lucide-react";

interface EmptyStateBoxProps {
  icon: LucideIcon;
  title: string;
  description: string;
  hint?: string;
  minHeightClass?: string;
}

export function EmptyStateBox({
  icon: Icon,
  title,
  description,
  hint,
  minHeightClass = "min-h-48",
}: EmptyStateBoxProps) {
  return (
    <div
      className={`flex ${minHeightClass} flex-col items-center justify-center rounded-xl border border-dashed border-[#D8D0C1] bg-[#FAF8F3] p-6 text-center`}
    >
      <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#E5DFD3] bg-white text-[#0B3B2E] shadow-2xs">
        <Icon className="h-5 w-5" aria-hidden="true" />
      </div>
      <h3 className="mt-3 text-sm font-semibold text-[#1C2120]">{title}</h3>
      <p className="mt-1 max-w-md text-xs leading-relaxed text-[#5C6662]">
        {description}
      </p>
      {hint && (
        <p className="mt-2.5 text-[11px] font-medium text-[#6E511D]">{hint}</p>
      )}
    </div>
  );
}
