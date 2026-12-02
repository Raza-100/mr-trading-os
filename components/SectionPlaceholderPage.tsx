import React from "react";
import Link from "next/link";
import { ArrowLeft, Layers } from "lucide-react";
import { SurfaceCard } from "./ui/SurfaceCard";
import { StatusBadge } from "./ui/StatusBadge";

interface SectionPlaceholderPageProps {
  title: string;
  subtitle: string;
  milestoneNote: string;
  items: string[];
  children?: React.ReactNode;
}

export function SectionPlaceholderPage({
  title,
  subtitle,
  milestoneNote,
  items,
  children,
}: SectionPlaceholderPageProps) {
  return (
    <div className="space-y-6">
      <SurfaceCard>
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge label="Milestone 1 UI Shell" tone="gold" />
              <span className="text-xs text-[#5C6662]">{milestoneNote}</span>
            </div>
            <h1 className="text-2xl font-semibold tracking-tight text-[#1C2120] sm:text-3xl">
              {title}
            </h1>
            <p className="max-w-3xl text-sm leading-relaxed text-[#5C6662]">
              {subtitle}
            </p>
          </div>

          <Link
            href="/"
            className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-[#E5DFD3] bg-[#FAF8F3] px-4 py-2.5 text-xs font-semibold text-[#1C2120] transition-colors hover:border-[#C8A96E] hover:bg-[#F3EFE6]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Dashboard</span>
          </Link>
        </div>
      </SurfaceCard>

      {children}

      <SurfaceCard>
        <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-[#0B3B2E] uppercase">
          <Layers className="h-4 w-4 text-[#C8A96E]" aria-hidden="true" />
          <span>Planned Capabilities for Future Milestones</span>
        </div>
        <ul className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <li
              key={item}
              className="flex items-center gap-2.5 rounded-xl border border-[#E5DFD3] bg-[#FAF8F3] px-3.5 py-2.5 text-xs font-medium text-[#1C2120]"
            >
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#0B3B2E]"
              />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </SurfaceCard>
    </div>
  );
}
