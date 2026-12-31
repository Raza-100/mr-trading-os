"use client";

import React, { useActionState, useMemo, useState } from "react";
import {
  Search,
  ScanBarcode,
  ShoppingCart,
  CreditCard,
  Plus,
  Minus,
  Trash2,
} from "lucide-react";
import type { ProductRow } from "@/types/database";
import { SurfaceCard } from "@/components/ui/SurfaceCard";
import { StatusBadge } from "@/components/ui/StatusBadge";
import {
  completeSaleAction,
  type CheckoutActionState,
} from "./actions";

export interface BillingCustomerOption {
  id: string;
  full_name: string;
  phone: string;
}

interface CartEntry {
  product: ProductRow;
  quantity: number;
}

const INITIAL_STATE: CheckoutActionState = { ok: false, message: "" };

export function BillingClient({
  products,
  customers,
}: {
  products: ProductRow[];
  customers: BillingCustomerOption[];
}) {
  const [searchQuery, setSearchQuery] = useState("");
  const [barcodeQuery, setBarcodeQuery] = useState("");
  const [quickAddFeedback, setQuickAddFeedback] = useState<string | null>(null);
  const [cart, setCart] = useState<CartEntry[]>([]);
  const [customerId, setCustomerId] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"cash" | "upi" | "card">("cash");
  const [discountInput, setDiscountInput] = useState("0");
  const [taxInput, setTaxInput] = useState("0");

  const [state, formAction, isPending] = useActionState(
    completeSaleAction,
    INITIAL_STATE
  );

  // Reset during render when a new action result arrives (no effect needed).
  const [handledState, setHandledState] = useState(state);
  if (state !== handledState) {
    setHandledState(state);
    if (state.ok) {
      setCart([]);
      setCustomerId("");
      setCustomerName("");
      setDiscountInput("0");
      setTaxInput("0");
      setQuickAddFeedback(null);
    }
  }

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const bq = barcodeQuery.trim().toLowerCase();

    return products.filter((p) => {
      if (bq && !(p.barcode ?? "").toLowerCase().includes(bq)) {
        return false;
      }
      if (q) {
        const hit =
          p.name.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [products, searchQuery, barcodeQuery]);

  function handleCustomerSelect(nextId: string) {
    setCustomerId(nextId);
    if (!nextId) {
      return;
    }
    const matched = customers.find((c) => c.id === nextId);
    if (matched) {
      setCustomerName(matched.full_name);
    }
  }

  function addToCart(product: ProductRow): boolean {
    const maxStock = Number(product.stock_quantity ?? 0);
    if (maxStock <= 0) {
      setQuickAddFeedback(`${product.name} (${product.sku}) is out of stock.`);
      return false;
    }

    setCart((prev) => {
      const existing = prev.find((c) => c.product.id === product.id);
      if (existing) {
        const nextQty = Math.min(maxStock, existing.quantity + 1);
        return prev.map((c) =>
          c.product.id === product.id ? { ...c, quantity: nextQty } : c
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
    setQuickAddFeedback(`Added ${product.name} (${product.sku}) to bill.`);
    return true;
  }

  function updateQty(productId: string, nextQty: number) {
    setCart((prev) =>
      prev
        .map((entry) => {
          if (entry.product.id !== productId) return entry;
          const maxStock = Number(entry.product.stock_quantity ?? 0);
          if (nextQty <= 0) return null;
          return {
            ...entry,
            quantity: Math.min(maxStock, nextQty),
          };
        })
        .filter((entry): entry is CartEntry => entry !== null)
    );
  }

  function handleBarcodeChange(val: string) {
    setBarcodeQuery(val);
    const trimmed = val.trim().toLowerCase();
    if (!trimmed) return;
    const exactMatch = products.find(
      (p) => (p.barcode ?? "").toLowerCase() === trimmed
    );
    if (exactMatch && Number(exactMatch.stock_quantity ?? 0) > 0) {
      addToCart(exactMatch);
      setBarcodeQuery("");
    }
  }

  function handleBarcodeKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key !== "Enter") return;
    e.preventDefault();
    const trimmed = barcodeQuery.trim().toLowerCase();
    if (!trimmed) return;

    const match =
      products.find((p) => (p.barcode ?? "").toLowerCase() === trimmed) ??
      products.find((p) => (p.barcode ?? "").toLowerCase().includes(trimmed));

    if (!match) {
      setQuickAddFeedback(`No product found for barcode "${barcodeQuery.trim()}".`);
      return;
    }

    if (addToCart(match)) {
      setBarcodeQuery("");
    }
  }

  function handleSearchKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key !== "Enter") return;
    e.preventDefault();
    const trimmed = searchQuery.trim().toLowerCase();
    if (!trimmed) return;

    const exactSkuMatch = products.find((p) => p.sku.toLowerCase() === trimmed);
    const candidate =
      exactSkuMatch ??
      filteredProducts.find((p) => Number(p.stock_quantity ?? 0) > 0) ??
      filteredProducts[0];

    if (!candidate) {
      setQuickAddFeedback(`No active product found for "${searchQuery.trim()}".`);
      return;
    }

    if (addToCart(candidate)) {
      setSearchQuery("");
    }
  }

  const subtotal = useMemo(
    () =>
      cart.reduce(
        (sum, item) => sum + Number(item.product.selling_price ?? 0) * item.quantity,
        0
      ),
    [cart]
  );

  const discountAmount = useMemo(() => {
    const d = Number(discountInput);
    if (Number.isNaN(d) || d < 0) return 0;
    return Math.min(d, subtotal);
  }, [discountInput, subtotal]);

  const taxAmount = useMemo(() => {
    const t = Number(taxInput);
    if (Number.isNaN(t) || t < 0) return 0;
    return t;
  }, [taxInput]);

  const grandTotal = Math.max(0, subtotal - discountAmount + taxAmount);

  const serializedCart = JSON.stringify(
    cart.map((c) => ({ productId: c.product.id, quantity: c.quantity }))
  );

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
        <SurfaceCard className="space-y-4 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F3EFE6] pb-4">
            <div>
              <h2 className="text-base font-semibold text-[#1C2120]">
                Counter Item Lookup
              </h2>
              <p className="text-xs text-[#5C6662]">
                Search SKU/name or scan barcode (Enter adds matching item immediately)
              </p>
            </div>
            <StatusBadge label="Live POS" tone="gold" />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="flex items-center gap-2 rounded-xl border border-[#E5DFD3] bg-[#FAF8F3] px-3.5 py-2.5 text-xs text-[#1C2120]">
              <Search className="h-4 w-4 shrink-0 text-[#0B3B2E]" aria-hidden="true" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={handleSearchKeyDown}
                placeholder="SKU or name + Enter to add..."
                className="w-full bg-transparent text-xs text-[#1C2120] placeholder:text-[#5C6662] focus:outline-none"
              />
            </label>

            <label className="flex items-center gap-2 rounded-xl border border-[#E5DFD3] bg-[#FAF8F3] px-3.5 py-2.5 text-xs text-[#1C2120]">
              <ScanBarcode className="h-4 w-4 shrink-0 text-[#0B3B2E]" aria-hidden="true" />
              <input
                type="text"
                value={barcodeQuery}
                onChange={(e) => handleBarcodeChange(e.target.value)}
                onKeyDown={handleBarcodeKeyDown}
                placeholder="Barcode auto-adds or press Enter..."
                className="w-full bg-transparent text-xs text-[#1C2120] placeholder:text-[#5C6662] focus:outline-none"
              />
            </label>
          </div>

          {quickAddFeedback && (
            <p className="text-[11px] font-medium text-[#5C6662]">
              {quickAddFeedback}
            </p>
          )}

          <div className="max-h-96 overflow-y-auto divide-y divide-[#F3EFE6] rounded-xl border border-[#E5DFD3]">
            {filteredProducts.length === 0 ? (
              <div className="p-6 text-center text-xs text-[#5C6662]">
                No matching active products found.
              </div>
            ) : (
              filteredProducts.map((product) => {
                const stockQty = Number(product.stock_quantity ?? 0);
                const outOfStock = stockQty <= 0;
                return (
                  <div
                    key={product.id}
                    className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-[#FAF8F3]"
                  >
                    <div>
                      <p className="text-xs font-semibold text-[#1C2120]">
                        {product.name}
                      </p>
                      <p className="font-mono text-[11px] text-[#5C6662]">
                        {product.sku} · Stock: {stockQty} {product.unit} · Rs.{" "}
                        {Number(product.selling_price).toFixed(2)}
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={outOfStock}
                      onClick={() => addToCart(product)}
                      className="inline-flex items-center gap-1 rounded-xl bg-[#0B3B2E] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#092F24] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{outOfStock ? "Out" : "Add"}</span>
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </SurfaceCard>

        <SurfaceCard className="space-y-4 lg:col-span-5">
          <div className="flex items-center justify-between gap-2 border-b border-[#F3EFE6] pb-4">
            <h2 className="text-base font-semibold text-[#1C2120]">
              Current Bill & Checkout
            </h2>
            <StatusBadge
              label={`${cart.length} item${cart.length === 1 ? "" : "s"}`}
              tone="neutral"
            />
          </div>

          {cart.length === 0 ? (
            <div className="flex min-h-40 flex-col items-center justify-center rounded-xl border border-dashed border-[#D8D0C1] bg-[#FAF8F3] p-5 text-center">
              <ShoppingCart className="h-6 w-6 text-[#5C6662]" aria-hidden="true" />
              <p className="mt-2 text-xs font-semibold text-[#1C2120]">
                Bill cart is empty
              </p>
              <p className="mt-1 text-[11px] text-[#5C6662]">
                Click Add next to an item or scan its barcode to start billing.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-[#F3EFE6] rounded-xl border border-[#E5DFD3] px-3">
              {cart.map((entry) => {
                const lineTotal =
                  Number(entry.product.selling_price ?? 0) * entry.quantity;
                return (
                  <li
                    key={entry.product.id}
                    className="flex items-center justify-between gap-2 py-2.5 text-xs"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold text-[#1C2120]">
                        {entry.product.name}
                      </p>
                      <p className="font-mono text-[11px] text-[#5C6662]">
                        Rs. {Number(entry.product.selling_price).toFixed(2)} x{" "}
                        {entry.quantity} = Rs. {lineTotal.toFixed(2)}
                      </p>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => updateQty(entry.product.id, entry.quantity - 1)}
                        className="rounded-lg border border-[#E5DFD3] p-1 text-[#1C2120] hover:bg-[#FAF8F3]"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="w-7 text-center font-mono font-semibold">
                        {entry.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQty(entry.product.id, entry.quantity + 1)}
                        className="rounded-lg border border-[#E5DFD3] p-1 text-[#1C2120] hover:bg-[#FAF8F3]"
                        aria-label="Increase quantity"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => updateQty(entry.product.id, 0)}
                        className="rounded-lg p-1 text-[#5C6662] hover:bg-[#FAF8F3] hover:text-red-700"
                        aria-label="Remove item"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          <form action={formAction} className="space-y-3">
            <input type="hidden" name="cart_json" value={serializedCart} />
            <input type="hidden" name="payment_method" value={paymentMethod} />

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="customer_name"
                  className="block text-xs font-semibold text-[#1C2120]"
                >
                  Customer Name (Optional)
                </label>
                <input
                  id="customer_name"
                  name="customer_name"
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Type name for invoice..."
                  className="mt-1 w-full rounded-xl border border-[#E5DFD3] bg-[#FAF8F3] px-3 py-2 text-xs text-[#1C2120] placeholder:text-[#5C6662]"
                />
              </div>

              <div>
                <label
                  htmlFor="customer_id"
                  className="block text-xs font-semibold text-[#1C2120]"
                >
                  Saved Customer (Optional)
                </label>
                <select
                  id="customer_id"
                  name="customer_id"
                  value={customerId}
                  onChange={(e) => handleCustomerSelect(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#E5DFD3] bg-[#FAF8F3] px-3 py-2 text-xs text-[#1C2120]"
                >
                  <option value="">None (Walk-in / Typed)</option>
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.full_name} ({c.phone})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="discount_amount"
                  className="block text-xs font-semibold text-[#1C2120]"
                >
                  Discount (Rs.)
                </label>
                <input
                  id="discount_amount"
                  name="discount_amount"
                  type="number"
                  step="0.01"
                  min="0"
                  value={discountInput}
                  onChange={(e) => setDiscountInput(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#E5DFD3] bg-[#FAF8F3] px-3 py-2 font-mono text-xs text-[#1C2120]"
                />
              </div>

              <div>
                <label
                  htmlFor="tax_amount"
                  className="block text-xs font-semibold text-[#1C2120]"
                >
                  Tax (Rs.)
                </label>
                <input
                  id="tax_amount"
                  name="tax_amount"
                  type="number"
                  step="0.01"
                  min="0"
                  value={taxInput}
                  onChange={(e) => setTaxInput(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#E5DFD3] bg-[#FAF8F3] px-3 py-2 font-mono text-xs text-[#1C2120]"
                />
              </div>
            </div>

            <dl className="space-y-2 rounded-xl bg-[#FAF8F3] p-3 text-xs">
              <div className="flex items-center justify-between text-[#5C6662]">
                <dt>Subtotal</dt>
                <dd className="font-mono">Rs. {subtotal.toFixed(2)}</dd>
              </div>
              <div className="flex items-center justify-between text-[#5C6662]">
                <dt>Discount</dt>
                <dd className="font-mono">-Rs. {discountAmount.toFixed(2)}</dd>
              </div>
              <div className="flex items-center justify-between text-[#5C6662]">
                <dt>Tax</dt>
                <dd className="font-mono">+Rs. {taxAmount.toFixed(2)}</dd>
              </div>
              <div className="flex items-center justify-between border-t border-[#E5DFD3] pt-2 text-sm font-semibold text-[#1C2120]">
                <dt>Grand Total</dt>
                <dd className="font-mono">Rs. {grandTotal.toFixed(2)}</dd>
              </div>
            </dl>

            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-[#1C2120]">Payment Method</p>
              <div className="grid grid-cols-3 gap-2">
                {(["cash", "upi", "card"] as const).map((method) => {
                  const active = paymentMethod === method;
                  return (
                    <button
                      key={method}
                      type="button"
                      onClick={() => setPaymentMethod(method)}
                      className={`rounded-xl border px-3 py-2 text-xs font-semibold uppercase ${
                        active
                          ? "border-[#0B3B2E] bg-[#0B3B2E] text-white"
                          : "border-[#E5DFD3] bg-[#FAF8F3] text-[#1C2120] hover:bg-[#F3EFE6]"
                      }`}
                    >
                      {method}
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="submit"
              disabled={isPending || cart.length === 0}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0B3B2E] px-4 py-3 text-xs font-semibold text-white hover:bg-[#092F24] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <CreditCard className="h-4 w-4" aria-hidden="true" />
              <span>
                {isPending
                  ? "Completing Bill..."
                  : `Complete Bill (Rs. ${grandTotal.toFixed(2)})`}
              </span>
            </button>
          </form>
        </SurfaceCard>
      </div>
    </div>
  );
}