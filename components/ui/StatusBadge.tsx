import React from "react";

type BadgeTone = "emerald" | "gold" | "neutral";

interface StatusBadgeProps {
  label: string;
  tone?: BadgeTone;
}

const TONE_CLASSES: Record<BadgeTone, string> = {
  emerald: "border-[#0B3B2E]/20 bg-[#E6EFE9] text-[#0B3B2E]",
  gold: "border-[#C8A96E]/55 bg-[#F3EFE6] text-[#6E511D]",
  neutral: "border-[#E5DFD3] bg-[#FAF8F3] text-[#5C6662]",
};

export function StatusBadge({ label, tone = "neutral" }: StatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap ${TONE_CLASSES[tone]}`}
    >
      {label}
    </span>
  );
}
