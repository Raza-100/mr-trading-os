import React from "react";
import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import type { ProductRow } from "@/types/database";
import { SurfaceCard } from "../ui/SurfaceCard";
import { StatusBadge } from "../ui/StatusBadge";
import { EmptyStateBox } from "../ui/EmptyStateBox";

export function LowStockPanel({
  items = [],
}: {
  items?: ProductRow[];
}) {
  return (
    <SurfaceCard className="flex h-full flex-col justify-between">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F3EFE6] pb-4">
        <div>
          <h2 className="text-base font-semibold text-[#1C2120]">
            Low-Stock Alerts
          </h2>
          <p className="text-xs text-[#5C6662]">
            Products approaching or below reorder threshold
          </p>
        </div>
        <StatusBadge
          label={items.length > 0 ? `${items.length} Alerts` : "Healthy"}
          tone={items.length > 0 ? "gold" : "neutral"}
        />
      </div>

      {items.length === 0 ? (
        <div className="mt-5">
          <EmptyStateBox
            icon={AlertTriangle}
            title="No Low-Stock Alerts Available"
            description="Products at or below their reorder threshold will appear here automatically once inventory stock is recorded."
            minHeightClass="min-h-52"
          />
        </div>
      ) : (
        <div className="mt-4 space-y-3">
          <ul className="divide-y divide-[#F3EFE6]">
            {items.slice(0, 6).map((item) => {
              const isOut = Number(item.stock_quantity) <= 0;
              return (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-3 py-2.5 text-xs"
                >
                  <div>
                    <p className="font-semibold text-[#1C2120]">{item.name}</p>
                    <p className="font-mono text-[#5C6662]">
                      {item.sku} · Reorder at {Number(item.reorder_level)}{" "}
                      {item.unit}
                    </p>
                  </div>
                  <div className="text-right">
                    <StatusBadge
                      label={
                        isOut
                          ? "Out of Stock"
                          : `${Number(item.stock_quantity)} ${item.unit}`
                      }
                      tone="gold"
                    />
                  </div>
                </li>
              );
            })}
          </ul>

          <div className="border-t border-[#F3EFE6] pt-3 text-right">
            <Link
              href="/stock-entry"
              className="text-xs font-semibold text-[#0B3B2E] hover:underline"
            >
              Restock in Stock Entry →
            </Link>
          </div>
        </div>
      )}
    </SurfaceCard>
  );
}


