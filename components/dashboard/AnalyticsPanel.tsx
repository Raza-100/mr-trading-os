"use client";

import React, { useState } from "react";
import { BarChart3 } from "lucide-react";
import { SurfaceCard } from "../ui/SurfaceCard";
import { StatusBadge } from "../ui/StatusBadge";
import { EmptyStateBox } from "../ui/EmptyStateBox";

const PREPARED_METRICS = [
  "Daily sales",
  "Weekly sales",
  "Monthly sales",
  "Gross profit",
  "Net profit",
  "Sales comparison",
] as const;

type MetricView = (typeof PREPARED_METRICS)[number];

export function AnalyticsPanel() {
  const [selectedView, setSelectedView] = useState<MetricView>("Daily sales");

  return (
    <SurfaceCard className="flex h-full flex-col justify-between">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F3EFE6] pb-4">
          <div>
            <h2 className="text-base font-semibold text-[#1C2120]">
              Sales & Profit Analytics
            </h2>
            <p className="text-xs text-[#5C6662]">
              Preview view selector — no fabricated numbers are displayed
            </p>
          </div>
          <StatusBadge label="Awaiting live data" tone="gold" />
        </div>

        <div
          role="tablist"
          aria-label="Analytics preview dimensions"
          className="mt-4 flex flex-wrap gap-1.5"
        >
          {PREPARED_METRICS.map((metric) => {
            const active = selectedView === metric;
            return (
              <button
                key={metric}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedView(metric)}
                className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                  active
                    ? "border-[#0B3B2E] bg-[#0B3B2E] text-[#FAF8F3]"
                    : "border-[#E5DFD3] bg-[#F3EFE6] text-[#1C2120] hover:border-[#C8A96E]"
                }`}
              >
                {metric}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-5">
        <EmptyStateBox
          icon={BarChart3}
          title={`${selectedView} — No Live Data Yet`}
          description={`The "${selectedView}" chart frame is ready for Milestone 7. Once Supabase PostgreSQL, POS billing, and expense records are connected, real figures will render here automatically.`}
          minHeightClass="min-h-52"
        />
      </div>
    </SurfaceCard>
  );
}
