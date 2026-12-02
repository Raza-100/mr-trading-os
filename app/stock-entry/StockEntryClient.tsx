"use client";

import React, { useActionState, useMemo, useState } from "react";
import { ScanBarcode, Search, LayersPlus } from "lucide-react";
import type { ProductRow } from "@/types/database";
import { SurfaceCard } from "@/components/ui/SurfaceCard";
import { StatusBadge } from "@/components/ui/StatusBadge";
import {
  recordStockMovementAction,
  type StockEntryActionState,
} from "./actions";

const INITIAL_STATE: StockEntryActionState = { ok: false, message: "" };

export function StockEntryClient({
  products,
}: {
  products: ProductRow[];
}) {
  const [barcodeInput, setBarcodeInput] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [selectedProductId, setSelectedProductId] = useState(
    products[0]?.id ?? ""
  );
  const [movementType, setMovementType] = useState<"stock_entry" | "adjustment">(
    "stock_entry"
  );
  const [quantity, setQuantity] = useState("10");
  const [unitCost, setUnitCost] = useState(
    products[0] ? String(products[0].cost_price ?? "") : ""
  );
  const [note, setNote] = useState("");

  const [state, formAction, isPending] = useActionState(
    recordStockMovementAction,
    INITIAL_STATE
  );

  const matchingProducts = useMemo(() => {
    const bq = barcodeInput.trim().toLowerCase();
    const sq = searchInput.trim().toLowerCase();

    return products.filter((p) => {
      if (bq && !(p.barcode ?? "").toLowerCase().includes(bq)) {
        return false;
      }
      if (sq) {
        const hit =
          p.name.toLowerCase().includes(sq) ||
          p.sku.toLowerCase().includes(sq) ||
          p.category.toLowerCase().includes(sq);
        if (!hit) return false;
      }
      return true;
    });
  }, [products, barcodeInput, searchInput]);

  const selectedProduct = useMemo(
    () => products.find((p) => p.id === selectedProductId) ?? null,
    [products, selectedProductId]
  );

  function handleBarcodeChange(val: string) {
    setBarcodeInput(val);
    const exact = products.find(
      (p) => (p.barcode ?? "").toLowerCase() === val.trim().toLowerCase()
    );
    if (exact) {
      setSelectedProductId(exact.id);
      setUnitCost(String(exact.cost_price ?? ""));
    }
  }

  function handleSelectProduct(id: string) {
    setSelectedProductId(id);
    const found = products.find((p) => p.id === id);
    if (found) {
      setUnitCost(String(found.cost_price ?? ""));
    }
  }

  return (
    <div className="space-y-6">
      {state.message && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs font-medium ${
            state.ok
              ? "border-emerald-200 bg-emerald-50 text-emerald-900"
              : "border-red-200 bg-red-50 text-red-900"
          }`}
        >
          {state.message}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <SurfaceCard className="lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F3EFE6] pb-4">
            <div>
              <h2 className="text-base font-semibold text-[#1C2120]">
                Record Stock Movement
              </h2>
              <p className="text-xs text-[#5C6662]">
                Updates `products.stock_quantity` and logs to `stock_movements`
              </p>
            </div>
            <StatusBadge label="Live DB" tone="gold" />
          </div>

          <form action={formAction} className="mt-5 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-[#1C2120]">
                  Barcode Quick Match
                </label>
                <div className="mt-1.5 flex items-center gap-2 rounded-xl border border-[#E5DFD3] bg-[#FAF8F3] px-3.5 py-2">
                  <ScanBarcode
                    className="h-4 w-4 shrink-0 text-[#0B3B2E]"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    value={barcodeInput}
                    onChange={(e) => handleBarcodeChange(e.target.value)}
                    placeholder="Scan or type barcode..."
                    className="w-full bg-transparent text-xs text-[#1C2120] placeholder:text-[#5C6662] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1C2120]">
                  Filter Product List
                </label>
                <div className="mt-1.5 flex items-center gap-2 rounded-xl border border-[#E5DFD3] bg-[#FAF8F3] px-3.5 py-2">
                  <Search
                    className="h-4 w-4 shrink-0 text-[#0B3B2E]"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    placeholder="Search name, SKU, or category..."
                    className="w-full bg-transparent text-xs text-[#1C2120] placeholder:text-[#5C6662] focus:outline-none"
                  />
                </div>
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="product_id"
                  className="block text-xs font-semibold text-[#1C2120]"
                >
                  Product *
                </label>
                <select
                  id="product_id"
                  name="product_id"
                  required
                  value={selectedProductId}
                  onChange={(e) => handleSelectProduct(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[#E5DFD3] bg-[#FAF8F3] px-3.5 py-2.5 text-xs text-[#1C2120] focus:outline-none"
                >
                  {matchingProducts.length === 0 ? (
                    <option value="">No matching products</option>
                  ) : (
                    matchingProducts.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.sku}) — Stock: {Number(p.stock_quantity)}{" "}
                        {p.unit}
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div>
                <label
                  htmlFor="movement_type"
                  className="block text-xs font-semibold text-[#1C2120]"
                >
                  Movement Type
                </label>
                <select
                  id="movement_type"
                  name="movement_type"
                  value={movementType}
                  onChange={(e) =>
                    setMovementType(
                      e.target.value === "adjustment"
                        ? "adjustment"
                        : "stock_entry"
                    )
                  }
                  className="mt-1.5 w-full rounded-xl border border-[#E5DFD3] bg-[#FAF8F3] px-3.5 py-2.5 text-xs text-[#1C2120] focus:outline-none"
                >
                  <option value="stock_entry">Incoming Stock (stock_entry)</option>
                  <option value="adjustment">
                    Stock Adjustment (+/- adjustment)
                  </option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="quantity"
                  className="block text-xs font-semibold text-[#1C2120]"
                >
                  Quantity{" "}
                  {movementType === "adjustment" ? "(use + or -)" : "(+)"} *
                </label>
                <input
                  id="quantity"
                  name="quantity"
                  type="number"
                  step="0.001"
                  required
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[#E5DFD3] bg-[#FAF8F3] px-3.5 py-2.5 font-mono text-xs text-[#1C2120] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="unit_cost"
                  className="block text-xs font-semibold text-[#1C2120]"
                >
                  Unit Cost (₹)
                </label>
                <input
                  id="unit_cost"
                  name="unit_cost"
                  type="number"
                  step="0.01"
                  min="0"
                  value={unitCost}
                  onChange={(e) => setUnitCost(e.target.value)}
                  placeholder="Optional cost update"
                  className="mt-1.5 w-full rounded-xl border border-[#E5DFD3] bg-[#FAF8F3] px-3.5 py-2.5 font-mono text-xs text-[#1C2120] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="reference_note"
                  className="block text-xs font-semibold text-[#1C2120]"
                >
                  Reference / Note
                </label>
                <input
                  id="reference_note"
                  name="reference_note"
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="e.g. Invoice #104 or shelf recount"
                  className="mt-1.5 w-full rounded-xl border border-[#E5DFD3] bg-[#FAF8F3] px-3.5 py-2.5 text-xs text-[#1C2120] focus:outline-none"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#F3EFE6] pt-4">
              <span className="text-xs text-[#5C6662]">
                {selectedProduct
                  ? `Current stock for ${selectedProduct.sku}: ${Number(selectedProduct.stock_quantity)} ${selectedProduct.unit}`
                  : "Select a product to view current stock"}
              </span>

              <button
                type="submit"
                disabled={isPending || !selectedProductId}
                className="inline-flex items-center gap-2 rounded-xl bg-[#0B3B2E] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#092F24] disabled:opacity-60"
              >
                <LayersPlus className="h-4 w-4" aria-hidden="true" />
                <span>{isPending ? "Saving..." : "Commit Stock Movement"}</span>
              </button>
            </div>
          </form>
        </SurfaceCard>

        <SurfaceCard className="lg:col-span-5">
          <div className="flex items-center justify-between gap-2 border-b border-[#F3EFE6] pb-4">
            <h2 className="text-base font-semibold text-[#1C2120]">
              Selected Item Summary
            </h2>
            <StatusBadge
              label={selectedProduct ? selectedProduct.sku : "None"}
              tone="neutral"
            />
          </div>

          {selectedProduct ? (
            <dl className="mt-4 space-y-3 text-xs">
              <div className="flex justify-between">
                <dt className="text-[#5C6662]">Product</dt>
                <dd className="font-semibold text-[#1C2120]">
                  {selectedProduct.name}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#5C6662]">Category</dt>
                <dd className="text-[#1C2120]">{selectedProduct.category}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#5C6662]">On-Hand Stock</dt>
                <dd className="font-mono font-semibold text-[#1C2120]">
                  {Number(selectedProduct.stock_quantity)} {selectedProduct.unit}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#5C6662]">Reorder Level</dt>
                <dd className="font-mono text-[#1C2120]">
                  {Number(selectedProduct.reorder_level)} {selectedProduct.unit}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#5C6662]">Cost / Selling Price</dt>
                <dd className="font-mono text-[#1C2120]">
                  ₹{Number(selectedProduct.cost_price).toFixed(2)} / ₹
                  {Number(selectedProduct.selling_price).toFixed(2)}
                </dd>
              </div>
            </dl>
          ) : (
            <p className="mt-4 text-xs text-[#5C6662]">
              No active products available yet. Add products on the Inventory
              page first.
            </p>
          )}
        </SurfaceCard>
      </div>
    </div>
  );
}

