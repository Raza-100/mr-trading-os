"use client";

import React, { useActionState, useMemo, useState } from "react";
import { Boxes, Search, ScanBarcode, Plus, Pencil, X } from "lucide-react";
import type { ProductRow } from "@/types/database";
import { SurfaceCard } from "@/components/ui/SurfaceCard";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { EmptyStateBox } from "@/components/ui/EmptyStateBox";
import {
  createProductAction,
  updateProductAction,
  type InventoryActionState,
} from "./actions";

const INITIAL_STATE: InventoryActionState = { ok: false, message: "" };

function getStockStatus(product: ProductRow): {
  label: string;
  tone: "gold" | "neutral";
} {
  if (Number(product.stock_quantity) <= 0) {
    return { label: "Out of Stock", tone: "gold" };
  }
  if (Number(product.stock_quantity) <= Number(product.reorder_level)) {
    return { label: "Low Stock", tone: "gold" };
  }
  return { label: "In Stock", tone: "neutral" };
}

export function InventoryClient({
  initialProducts,
}: {
  initialProducts: ProductRow[];
}) {
  const [searchQuery, setSearchQuery] = useState("");
  const [barcodeQuery, setBarcodeQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ProductRow | null>(null);

  const [createState, createFormAction, isCreating] = useActionState(
    createProductAction,
    INITIAL_STATE
  );
  const [updateState, updateFormAction, isUpdating] = useActionState(
    updateProductAction,
    INITIAL_STATE
  );

  // Reset during render when a new action result arrives (no effect needed).
  const [handledState, setHandledState] = useState(updateState);
  if (updateState !== handledState) {
    setHandledState(updateState);
    if (updateState.ok) {
      setEditingProduct(null);
    }
  }

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const p of initialProducts) {
      if (p.category) set.add(p.category);
    }
    return ["ALL", ...Array.from(set).sort()];
  }, [initialProducts]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const bq = barcodeQuery.trim().toLowerCase();

    return initialProducts.filter((item) => {
      if (selectedCategory !== "ALL" && item.category !== selectedCategory) {
        return false;
      }
      if (bq) {
        const barcodeMatch = (item.barcode ?? "").toLowerCase().includes(bq);
        if (!barcodeMatch) return false;
      }
      if (q) {
        const nameMatch = item.name.toLowerCase().includes(q);
        const skuMatch = item.sku.toLowerCase().includes(q);
        const catMatch = item.category.toLowerCase().includes(q);
        if (!nameMatch && !skuMatch && !catMatch) return false;
      }
      return true;
    });
  }, [initialProducts, searchQuery, barcodeQuery, selectedCategory]);

  const activeBanner = updateState.message ? updateState : createState;

  return (
    <div className="space-y-6">
      {activeBanner.message && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs font-medium ${
            activeBanner.ok
              ? "border-emerald-200 bg-emerald-50 text-emerald-900"
              : "border-red-200 bg-red-50 text-red-900"
          }`}
        >
          {activeBanner.message}
        </div>
      )}

      {showCreateForm && (
        <SurfaceCard>
          <div className="flex items-center justify-between border-b border-[#F3EFE6] pb-3">
            <div>
              <h2 className="text-base font-semibold text-[#1C2120]">
                Add New Product
              </h2>
              <p className="text-xs text-[#5C6662]">
                Creates a new SKU in Supabase products table
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              className="rounded-lg p-1.5 text-[#5C6662] hover:bg-[#F3EFE6]"
              aria-label="Close form"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <form
            action={createFormAction}
            className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
          >
            <div>
              <label className="block text-xs font-semibold text-[#1C2120]">
                SKU *
              </label>
              <input
                name="sku"
                required
                placeholder="SKU-1004"
                className="mt-1 w-full rounded-xl border border-[#E5DFD3] bg-[#FAF8F3] px-3 py-2 text-xs text-[#1C2120]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1C2120]">
                Product Name *
              </label>
              <input
                name="name"
                required
                placeholder="Sugar 1kg"
                className="mt-1 w-full rounded-xl border border-[#E5DFD3] bg-[#FAF8F3] px-3 py-2 text-xs text-[#1C2120]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1C2120]">
                Barcode
              </label>
              <input
                name="barcode"
                placeholder="8901234567893"
                className="mt-1 w-full rounded-xl border border-[#E5DFD3] bg-[#FAF8F3] px-3 py-2 text-xs text-[#1C2120]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1C2120]">
                Category
              </label>
              <input
                name="category"
                defaultValue="General"
                className="mt-1 w-full rounded-xl border border-[#E5DFD3] bg-[#FAF8F3] px-3 py-2 text-xs text-[#1C2120]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1C2120]">
                Unit
              </label>
              <input
                name="unit"
                defaultValue="pcs"
                placeholder="pcs / kg / bag / bottle"
                className="mt-1 w-full rounded-xl border border-[#E5DFD3] bg-[#FAF8F3] px-3 py-2 text-xs text-[#1C2120]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1C2120]">
                Cost Price
              </label>
              <input
                name="cost_price"
                type="number"
                step="0.01"
                min="0"
                defaultValue="0"
                className="mt-1 w-full rounded-xl border border-[#E5DFD3] bg-[#FAF8F3] px-3 py-2 font-mono text-xs text-[#1C2120]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1C2120]">
                Selling Price
              </label>
              <input
                name="selling_price"
                type="number"
                step="0.01"
                min="0"
                defaultValue="0"
                className="mt-1 w-full rounded-xl border border-[#E5DFD3] bg-[#FAF8F3] px-3 py-2 font-mono text-xs text-[#1C2120]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1C2120]">
                Opening Stock & Reorder Level
              </label>
              <div className="mt-1 grid grid-cols-2 gap-2">
                <input
                  name="stock_quantity"
                  type="number"
                  step="0.001"
                  min="0"
                  defaultValue="0"
                  aria-label="Opening Stock"
                  className="w-full rounded-xl border border-[#E5DFD3] bg-[#FAF8F3] px-2.5 py-2 font-mono text-xs text-[#1C2120]"
                />
                <input
                  name="reorder_level"
                  type="number"
                  step="0.001"
                  min="0"
                  defaultValue="5"
                  aria-label="Reorder Level"
                  className="w-full rounded-xl border border-[#E5DFD3] bg-[#FAF8F3] px-2.5 py-2 font-mono text-xs text-[#1C2120]"
                />
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-[#F3EFE6] pt-3 sm:col-span-2 lg:col-span-4">
              <label className="inline-flex items-center gap-2 text-xs text-[#1C2120]">
                <input
                  type="checkbox"
                  name="is_published_online"
                  defaultChecked
                  className="rounded border-[#E5DFD3]"
                />
                <span>Published to customer online catalog</span>
              </label>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowCreateForm(false)}
                  className="rounded-xl border border-[#E5DFD3] px-4 py-2 text-xs font-semibold text-[#5C6662] hover:bg-[#FAF8F3]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreating}
                  className="rounded-xl bg-[#0B3B2E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#092F24] disabled:opacity-60"
                >
                  {isCreating ? "Saving..." : "Save Product"}
                </button>
              </div>
            </div>
          </form>
        </SurfaceCard>
      )}

      {editingProduct && (
        <SurfaceCard>
          <div className="flex items-center justify-between border-b border-[#F3EFE6] pb-3">
            <div>
              <h2 className="text-base font-semibold text-[#1C2120]">
                Edit Product - {editingProduct.sku}
              </h2>
              <p className="text-xs text-[#5C6662]">
                Use Stock Entry to record incoming stock or stock adjustments
              </p>
            </div>
            <button
              type="button"
              onClick={() => setEditingProduct(null)}
              className="rounded-lg p-1.5 text-[#5C6662] hover:bg-[#F3EFE6]"
              aria-label="Close edit form"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <form
            key={editingProduct.id}
            action={updateFormAction}
            className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
          >
            <input type="hidden" name="id" value={editingProduct.id} />

            <div>
              <label className="block text-xs font-semibold text-[#1C2120]">
                Product Name *
              </label>
              <input
                name="name"
                required
                defaultValue={editingProduct.name}
                className="mt-1 w-full rounded-xl border border-[#E5DFD3] bg-[#FAF8F3] px-3 py-2 text-xs text-[#1C2120]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1C2120]">
                Category
              </label>
              <input
                name="category"
                defaultValue={editingProduct.category}
                className="mt-1 w-full rounded-xl border border-[#E5DFD3] bg-[#FAF8F3] px-3 py-2 text-xs text-[#1C2120]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1C2120]">
                Unit
              </label>
              <input
                name="unit"
                defaultValue={editingProduct.unit}
                className="mt-1 w-full rounded-xl border border-[#E5DFD3] bg-[#FAF8F3] px-3 py-2 text-xs text-[#1C2120]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1C2120]">
                Reorder Level
              </label>
              <input
                name="reorder_level"
                type="number"
                step="0.001"
                min="0"
                defaultValue={editingProduct.reorder_level}
                className="mt-1 w-full rounded-xl border border-[#E5DFD3] bg-[#FAF8F3] px-3 py-2 font-mono text-xs text-[#1C2120]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1C2120]">
                Cost Price
              </label>
              <input
                name="cost_price"
                type="number"
                step="0.01"
                min="0"
                defaultValue={editingProduct.cost_price}
                className="mt-1 w-full rounded-xl border border-[#E5DFD3] bg-[#FAF8F3] px-3 py-2 font-mono text-xs text-[#1C2120]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1C2120]">
                Selling Price
              </label>
              <input
                name="selling_price"
                type="number"
                step="0.01"
                min="0"
                defaultValue={editingProduct.selling_price}
                className="mt-1 w-full rounded-xl border border-[#E5DFD3] bg-[#FAF8F3] px-3 py-2 font-mono text-xs text-[#1C2120]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-4 sm:col-span-2">
              <label className="inline-flex items-center gap-2 text-xs text-[#1C2120]">
                <input
                  type="checkbox"
                  name="is_published_online"
                  defaultChecked={editingProduct.is_published_online}
                  className="rounded border-[#E5DFD3]"
                />
                <span>Published to customer online catalog</span>
              </label>

              <label className="inline-flex items-center gap-2 text-xs text-[#1C2120]">
                <input
                  type="checkbox"
                  name="is_active"
                  defaultChecked={editingProduct.is_active ?? true}
                  className="rounded border-[#E5DFD3]"
                />
                <span>Active in store catalog (uncheck to archive)</span>
              </label>
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-[#F3EFE6] pt-3 sm:col-span-2 lg:col-span-4">
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="rounded-xl border border-[#E5DFD3] px-4 py-2 text-xs font-semibold text-[#5C6662] hover:bg-[#FAF8F3]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isUpdating}
                className="rounded-xl bg-[#0B3B2E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#092F24] disabled:opacity-60"
              >
                {isUpdating ? "Updating..." : "Update Product"}
              </button>
            </div>
          </form>
        </SurfaceCard>
      )}

      <SurfaceCard>
        <div className="flex flex-col gap-4 border-b border-[#F3EFE6] pb-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-3">
            <label className="flex items-center gap-2 rounded-xl border border-[#E5DFD3] bg-[#FAF8F3] px-3.5 py-2 text-xs text-[#1C2120]">
              <Search className="h-4 w-4 shrink-0 text-[#5C6662]" aria-hidden="true" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search product or SKU..."
                className="w-full bg-transparent text-xs text-[#1C2120] placeholder:text-[#5C6662] focus:outline-none"
              />
            </label>

            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              aria-label="Filter by category"
              className="rounded-xl border border-[#E5DFD3] bg-[#FAF8F3] px-3.5 py-2 text-xs text-[#1C2120] focus:outline-none"
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat === "ALL" ? "All Categories" : cat}
                </option>
              ))}
            </select>

            <label className="flex items-center gap-2 rounded-xl border border-[#E5DFD3] bg-[#FAF8F3] px-3.5 py-2 text-xs text-[#1C2120]">
              <ScanBarcode className="h-4 w-4 shrink-0 text-[#5C6662]" aria-hidden="true" />
              <input
                type="text"
                value={barcodeQuery}
                onChange={(e) => setBarcodeQuery(e.target.value)}
                placeholder="Filter by barcode..."
                className="w-full bg-transparent text-xs text-[#1C2120] placeholder:text-[#5C6662] focus:outline-none"
              />
            </label>
          </div>

          <button
            type="button"
            onClick={() => {
              setEditingProduct(null);
              setShowCreateForm((prev) => !prev);
            }}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0B3B2E] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#092F24]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add Product</span>
          </button>
        </div>

        {filteredProducts.length === 0 ? (
          <div className="mt-4">
            <EmptyStateBox
              icon={Boxes}
              title={
                initialProducts.length === 0
                  ? "No Products in Catalog Yet"
                  : "No Matching Products Found"
              }
              description={
                initialProducts.length === 0
                  ? "Click Add Product above or insert rows into public.products to populate your catalog."
                  : "Try clearing or adjusting your search, category, or barcode filter."
              }
              minHeightClass="min-h-44"
            />
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[780px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#E5DFD3] bg-[#FAF8F3] text-[#5C6662]">
                  <th className="px-3.5 py-3 font-semibold uppercase">Product name</th>
                  <th className="px-3.5 py-3 font-semibold uppercase">SKU</th>
                  <th className="px-3.5 py-3 font-semibold uppercase">Barcode</th>
                  <th className="px-3.5 py-3 font-semibold uppercase">Category</th>
                  <th className="px-3.5 py-3 font-semibold uppercase">Quantity</th>
                  <th className="px-3.5 py-3 font-semibold uppercase">Unit</th>
                  <th className="px-3.5 py-3 font-semibold uppercase">Price</th>
                  <th className="px-3.5 py-3 font-semibold uppercase">Stock status</th>
                  <th className="px-3.5 py-3 font-semibold uppercase text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3EFE6]">
                {filteredProducts.map((product) => {
                  const status = getStockStatus(product);
                  return (
                    <tr key={product.id} className="hover:bg-[#FAF8F3]/70">
                      <td className="px-3.5 py-3 font-medium text-[#1C2120]">
                        {product.name}
                      </td>
                      <td className="px-3.5 py-3 font-mono text-[#5C6662]">
                        {product.sku}
                      </td>
                      <td className="px-3.5 py-3 font-mono text-[#5C6662]">
                        {product.barcode ?? "-"}
                      </td>
                      <td className="px-3.5 py-3 text-[#1C2120]">
                        {product.category}
                      </td>
                      <td className="px-3.5 py-3 font-mono font-semibold text-[#1C2120]">
                        {Number(product.stock_quantity)}
                      </td>
                      <td className="px-3.5 py-3 text-[#5C6662]">
                        {product.unit}
                      </td>
                      <td className="px-3.5 py-3 font-mono text-[#1C2120]">
                        Rs. {Number(product.selling_price).toFixed(2)}
                      </td>
                      <td className="px-3.5 py-3">
                        <StatusBadge label={status.label} tone={status.tone} />
                      </td>
                      <td className="px-3.5 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            setShowCreateForm(false);
                            setEditingProduct(product);
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#E5DFD3] bg-white px-2.5 py-1.5 text-xs font-medium text-[#1C2120] hover:bg-[#FAF8F3]"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Edit</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </SurfaceCard>
    </div>
  );
}