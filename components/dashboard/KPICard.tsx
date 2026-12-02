import React from "react";
import type { LucideIcon } from "lucide-react";
import { StatusBadge } from "../ui/StatusBadge";

export interface KPICardProps {
  title: string;
  description: string;
  icon: LucideIcon;
  value?: string | number | null;
  badgeLabel?: string;
}

export function KPICard({
  title,
  description,
  icon: Icon,
  value,
  badgeLabel,
}: KPICardProps) {
  const hasValue = value !== undefined && value !== null && value !== "";
  const resolvedBadge = badgeLabel ?? (hasValue ? "Live" : "Awaiting live data");

  return (
    <article className="retail-card-lift group relative overflow-hidden rounded-2xl border border-[#E5DFD3] bg-white p-5 shadow-xs hover:border-[#C8A96E]">
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-[#0B3B2E] via-[#C8A96E] to-[#0B3B2E] opacity-60 transition-opacity group-hover:opacity-100"
      />

      <div className="flex flex-col justify-between">
        <div>
          <div className="flex items-start justify-between gap-3">
            <p className="text-xs font-semibold tracking-wider text-[#5C6662] uppercase">
              {title}
            </p>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#E5DFD3] bg-[#E6EFE9] text-[#0B3B2E] transition-colors group-hover:border-[#C8A96E] group-hover:bg-[#0B3B2E] group-hover:text-[#C8A96E]">
              <Icon className="h-5 w-5" aria-hidden="true" />
            </div>
          </div>

          <div className="mt-4 flex items-baseline justify-between gap-2">
            {hasValue ? (
              <span className="font-mono text-2xl font-semibold tabular-nums text-[#1C2120]">
                {value}
              </span>
            ) : (
              <span
                aria-label="No live value yet"
                className="font-mono text-2xl font-semibold tabular-nums text-[#1C2120]/45"
              >
                —
              </span>
            )}
            <StatusBadge
              label={resolvedBadge}
              tone={hasValue ? "gold" : "neutral"}
            />
          </div>
        </div>

        <p className="mt-4 border-t border-[#F3EFE6] pt-3 text-xs leading-relaxed text-[#5C6662]">
          {description}
        </p>
      </div>
    </article>
  );
}
