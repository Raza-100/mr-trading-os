import React from "react";
import Link from "next/link";
import { ArrowRight, Boxes, ScanBarcode, Sparkles } from "lucide-react";
import { StatusBadge } from "../ui/StatusBadge";

const ARCHITECTURE_PILLARS = [
  { label: "DATABASE", value: "Supabase PG (Pending)" },
  { label: "ACCESS CONTROL", value: "Owner • Worker • Customer" },
  { label: "COMMERCE & POS", value: "Counter + Online + Delivery" },
];

export function DashboardHero() {
  return (
    <section
      aria-label="Store overview banner"
      className="relative overflow-hidden rounded-2xl border border-[#C8A96E]/45 bg-[#0B3B2E] p-6 text-[#FAF8F3] shadow-sm sm:p-8"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 right-0 h-56 w-56 rounded-bl-full border-b border-l border-[#C8A96E]/15 bg-[#134E3E]/40"
      />

      <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
        <div className="max-w-2xl space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C8A96E]/50 bg-[#134E3E] px-3 py-1 font-mono text-[11px] font-semibold tracking-wider text-[#C8A96E] uppercase">
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              <span>Retail OS</span>
            </span>
            <StatusBadge label="Milestone 1 Foundation" tone="gold" />
          </div>

          <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
            MR Trading Co.
          </h1>
          <p className="text-sm font-medium text-[#C8A96E] sm:text-base">
            Your neighborhood store. Now smarter.
          </p>
          <p className="text-sm leading-relaxed text-[#FAF8F3]/80">
            Command workspace built for general store operations, barcode stock
            entry, POS billing, customer orders, and owner profit/loss insights.
          </p>
        </div>

        <div className="relative flex flex-wrap items-center gap-3">
          <Link
            href="/inventory"
            className="inline-flex items-center gap-2 rounded-xl border border-[#C8A96E] bg-[#C8A96E] px-4 py-2.5 text-sm font-semibold text-[#1C2120] transition-transform duration-150 hover:-translate-y-0.5 hover:bg-[#d5b982]"
          >
            <Boxes className="h-4 w-4" aria-hidden="true" />
            <span>Inventory</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link
            href="/stock-entry"
            className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-[#134E3E] px-4 py-2.5 text-sm font-medium text-white transition-transform duration-150 hover:-translate-y-0.5 hover:bg-[#19614d]"
          >
            <ScanBarcode className="h-4 w-4 text-[#C8A96E]" aria-hidden="true" />
            <span>Stock Entry</span>
          </Link>
        </div>
      </div>

      {/* Bottom Architecture Strip */}
      <div className="relative mt-6 grid grid-cols-1 gap-3 border-t border-white/10 pt-4 sm:grid-cols-3">
        {ARCHITECTURE_PILLARS.map((pillar) => (
          <div
            key={pillar.label}
            className="rounded-xl border border-white/10 bg-[#134E3E]/55 px-3.5 py-2.5"
          >
            <p className="font-mono text-[10px] tracking-widest text-[#C8A96E]/85 uppercase">
              {pillar.label}
            </p>
            <p className="mt-0.5 text-xs font-medium text-[#FAF8F3]">
              {pillar.value}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
