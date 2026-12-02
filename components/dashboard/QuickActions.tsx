import React from "react";
import Link from "next/link";
import { PlusCircle, Boxes, ReceiptText, ShoppingBag } from "lucide-react";
import { SurfaceCard } from "../ui/SurfaceCard";
import { StatusBadge } from "../ui/StatusBadge";

export function QuickActions() {
  return (
    <SurfaceCard>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F3EFE6] pb-4">
        <div>
          <h2 className="text-base font-semibold text-[#1C2120]">
            Quick Actions
          </h2>
          <p className="text-xs text-[#5C6662]">
            Direct navigation to core store pages; workflow actions unlock in
            later milestones
          </p>
        </div>
        <StatusBadge label="Navigation Ready" tone="emerald" />
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Link
          href="/stock-entry"
          className="flex flex-col justify-between rounded-xl border border-[#E5DFD3] bg-[#FAF8F3] p-4 transition-colors hover:border-[#C8A96E] hover:bg-[#F3EFE6]"
        >
          <div className="flex items-center justify-between gap-2">
            <PlusCircle className="h-5 w-5 text-[#0B3B2E]" aria-hidden="true" />
            <StatusBadge label="UI Preview" tone="gold" />
          </div>
          <div className="mt-3">
            <p className="text-sm font-semibold text-[#1C2120]">Add Stock</p>
            <p className="mt-0.5 text-xs text-[#5C6662]">
              Open stock entry intake layout
            </p>
          </div>
        </Link>

        <Link
          href="/inventory"
          className="flex flex-col justify-between rounded-xl border border-[#E5DFD3] bg-[#FAF8F3] p-4 transition-colors hover:border-[#C8A96E] hover:bg-[#F3EFE6]"
        >
          <div className="flex items-center justify-between gap-2">
            <Boxes className="h-5 w-5 text-[#0B3B2E]" aria-hidden="true" />
            <StatusBadge label="UI Preview" tone="neutral" />
          </div>
          <div className="mt-3">
            <p className="text-sm font-semibold text-[#1C2120]">Inventory</p>
            <p className="mt-0.5 text-xs text-[#5C6662]">
              Inspect product table structure
            </p>
          </div>
        </Link>

        <Link
          href="/billing"
          className="flex flex-col justify-between rounded-xl border border-[#E5DFD3] bg-[#FAF8F3] p-4 transition-colors hover:border-[#C8A96E] hover:bg-[#F3EFE6]"
        >
          <div className="flex items-center justify-between gap-2">
            <ReceiptText className="h-5 w-5 text-[#0B3B2E]" aria-hidden="true" />
            <StatusBadge label="Future POS" tone="gold" />
          </div>
          <div className="mt-3">
            <p className="text-sm font-semibold text-[#1C2120]">Create Bill</p>
            <p className="mt-0.5 text-xs text-[#5C6662]">
              Preview POS counter terminal layout
            </p>
          </div>
        </Link>

        <Link
          href="/orders"
          className="flex flex-col justify-between rounded-xl border border-[#E5DFD3] bg-[#FAF8F3] p-4 transition-colors hover:border-[#C8A96E] hover:bg-[#F3EFE6]"
        >
          <div className="flex items-center justify-between gap-2">
            <ShoppingBag className="h-5 w-5 text-[#0B3B2E]" aria-hidden="true" />
            <StatusBadge label="Future Orders" tone="neutral" />
          </div>
          <div className="mt-3">
            <p className="text-sm font-semibold text-[#1C2120]">View Orders</p>
            <p className="mt-0.5 text-xs text-[#5C6662]">
              Preview order & delivery queue layout
            </p>
          </div>
        </Link>
      </div>
    </SurfaceCard>
  );
}
