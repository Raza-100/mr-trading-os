"use client";

import React, { useActionState, useEffect, useMemo, useRef, useState } from "react";
import { Search, UserPlus, Users, Pencil, X } from "lucide-react";
import { SurfaceCard } from "@/components/ui/SurfaceCard";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { EmptyStateBox } from "@/components/ui/EmptyStateBox";
import {
  createCustomerAction,
  updateCustomerAction,
  type CustomerActionState,
} from "./actions";

export interface CustomerRecord {
  id: string;
  full_name: string;
  phone: string;
  email: string | null;
  delivery_address: string | null;
  created_at: string;
}

const INITIAL_STATE: CustomerActionState = { ok: false, message: "" };

export function CustomersClient({
  customers,
}: {
  customers: CustomerRecord[];
}) {
  const [query, setQuery] = useState("");
  const [editingCustomer, setEditingCustomer] = useState<CustomerRecord | null>(null);
  const formRef = useRef<HTMLFormElement>(null);

  const [createState, createFormAction, isCreating] = useActionState(
    createCustomerAction,
    INITIAL_STATE
  );
  const [updateState, updateFormAction, isUpdating] = useActionState(
    updateCustomerAction,
    INITIAL_STATE
  );

  useEffect(() => {
    if (createState.ok) {
      formRef.current?.reset();
    }
  }, [createState.ok]);

  // Reset during render when a new action result arrives (no effect needed).
  const [handledState, setHandledState] = useState(updateState);
  if (updateState !== handledState) {
    setHandledState(updateState);
    if (updateState.ok) {
      setEditingCustomer(null);
    }
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) =>
        c.full_name.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        (c.email ?? "").toLowerCase().includes(q) ||
        (c.delivery_address ?? "").toLowerCase().includes(q)
    );
  }, [customers, query]);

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

      {editingCustomer && (
        <SurfaceCard>
          <div className="flex items-center justify-between border-b border-[#F3EFE6] pb-3">
            <div>
              <h2 className="text-base font-semibold text-[#1C2120]">
                Edit Customer - {editingCustomer.full_name}
              </h2>
              <p className="text-xs text-[#5C6662]">
                Update contact phone, email, or delivery address
              </p>
            </div>
            <button
              type="button"
              onClick={() => setEditingCustomer(null)}
              className="rounded-lg p-1.5 text-[#5C6662] hover:bg-[#F3EFE6]"
              aria-label="Close customer edit form"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <form
            key={editingCustomer.id}
            action={updateFormAction}
            className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
          >
            <input type="hidden" name="id" value={editingCustomer.id} />

            <div>
              <label
                htmlFor="edit_full_name"
                className="block text-xs font-semibold text-[#1C2120]"
              >
                Full Name *
              </label>
              <input
                id="edit_full_name"
                name="full_name"
                type="text"
                required
                defaultValue={editingCustomer.full_name}
                className="mt-1 w-full rounded-xl border border-[#E5DFD3] bg-[#FAF8F3] px-3 py-2 text-xs text-[#1C2120]"
              />
            </div>

            <div>
              <label
                htmlFor="edit_phone"
                className="block text-xs font-semibold text-[#1C2120]"
              >
                Phone *
              </label>
              <input
                id="edit_phone"
                name="phone"
                type="text"
                required
                defaultValue={editingCustomer.phone}
                className="mt-1 w-full rounded-xl border border-[#E5DFD3] bg-[#FAF8F3] px-3 py-2 text-xs text-[#1C2120]"
              />
            </div>

            <div>
              <label
                htmlFor="edit_email"
                className="block text-xs font-semibold text-[#1C2120]"
              >
                Email
              </label>
              <input
                id="edit_email"
                name="email"
                type="email"
                defaultValue={editingCustomer.email ?? ""}
                placeholder="optional"
                className="mt-1 w-full rounded-xl border border-[#E5DFD3] bg-[#FAF8F3] px-3 py-2 text-xs text-[#1C2120]"
              />
            </div>

            <div>
              <label
                htmlFor="edit_delivery_address"
                className="block text-xs font-semibold text-[#1C2120]"
              >
                Delivery Address
              </label>
              <input
                id="edit_delivery_address"
                name="delivery_address"
                type="text"
                defaultValue={editingCustomer.delivery_address ?? ""}
                placeholder="Street, area, landmark"
                className="mt-1 w-full rounded-xl border border-[#E5DFD3] bg-[#FAF8F3] px-3 py-2 text-xs text-[#1C2120]"
              />
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-[#F3EFE6] pt-3 sm:col-span-2 lg:col-span-4">
              <button
                type="button"
                onClick={() => setEditingCustomer(null)}
                className="rounded-xl border border-[#E5DFD3] px-4 py-2 text-xs font-semibold text-[#5C6662] hover:bg-[#FAF8F3]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isUpdating}
                className="rounded-xl bg-[#0B3B2E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#092F24] disabled:opacity-60"
              >
                {isUpdating ? "Updating..." : "Update Customer"}
              </button>
            </div>
          </form>
        </SurfaceCard>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <SurfaceCard className="space-y-4 lg:col-span-4">
          <div className="flex items-center justify-between border-b border-[#F3EFE6] pb-3">
            <div>
              <h2 className="text-base font-semibold text-[#1C2120]">
                Add Customer
              </h2>
              <p className="text-xs text-[#5C6662]">
                Save repeat buyer contact and delivery details
              </p>
            </div>
            <UserPlus className="h-4 w-4 text-[#0B3B2E]" />
          </div>

          <form ref={formRef} action={createFormAction} className="space-y-3">
            <div>
              <label
                htmlFor="full_name"
                className="block text-xs font-semibold text-[#1C2120]"
              >
                Full Name *
              </label>
              <input
                id="full_name"
                name="full_name"
                type="text"
                required
                placeholder="e.g. Rajesh Nair"
                className="mt-1 w-full rounded-xl border border-[#E5DFD3] bg-[#FAF8F3] px-3 py-2 text-xs text-[#1C2120]"
              />
            </div>

            <div>
              <label
                htmlFor="phone"
                className="block text-xs font-semibold text-[#1C2120]"
              >
                Phone *
              </label>
              <input
                id="phone"
                name="phone"
                type="text"
                required
                placeholder="e.g. +91 98450 00000"
                className="mt-1 w-full rounded-xl border border-[#E5DFD3] bg-[#FAF8F3] px-3 py-2 text-xs text-[#1C2120]"
              />
            </div>

            <div>
              <label
                htmlFor="email"
                className="block text-xs font-semibold text-[#1C2120]"
              >
                Email
              </label>
              <input
                id="email"
                name="email"
                type="email"
                placeholder="optional"
                className="mt-1 w-full rounded-xl border border-[#E5DFD3] bg-[#FAF8F3] px-3 py-2 text-xs text-[#1C2120]"
              />
            </div>

            <div>
              <label
                htmlFor="delivery_address"
                className="block text-xs font-semibold text-[#1C2120]"
              >
                Delivery Address
              </label>
              <input
                id="delivery_address"
                name="delivery_address"
                type="text"
                placeholder="Street, area, landmark"
                className="mt-1 w-full rounded-xl border border-[#E5DFD3] bg-[#FAF8F3] px-3 py-2 text-xs text-[#1C2120]"
              />
            </div>

            <button
              type="submit"
              disabled={isCreating}
              className="w-full rounded-xl bg-[#0B3B2E] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#092F24] disabled:opacity-60"
            >
              {isCreating ? "Saving Customer..." : "Save Customer"}
            </button>
          </form>
        </SurfaceCard>

        <SurfaceCard className="space-y-4 lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F3EFE6] pb-3">
            <div className="flex items-center gap-2">
              <h2 className="text-base font-semibold text-[#1C2120]">
                Customer Directory
              </h2>
              <StatusBadge label={`${filtered.length}`} tone="neutral" />
            </div>

            <label className="flex w-full items-center gap-2 rounded-xl border border-[#E5DFD3] bg-[#FAF8F3] px-3 py-1.5 text-xs sm:w-64">
              <Search className="h-3.5 w-3.5 text-[#5C6662]" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search name, phone, address..."
                className="w-full bg-transparent text-xs text-[#1C2120] placeholder:text-[#5C6662] focus:outline-none"
              />
            </label>
          </div>

          {filtered.length === 0 ? (
            <EmptyStateBox
              icon={Users}
              title={customers.length === 0 ? "No Customers Yet" : "No Matching Customers"}
              description={
                customers.length === 0
                  ? "Add your first customer on the left to build your repeat buyer directory."
                  : "Try a different search term for name, phone, or address."
              }
              minHeightClass="min-h-40"
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E5DFD3] bg-[#FAF8F3] text-[#5C6662]">
                    <th className="px-3 py-2.5 font-semibold uppercase">Customer</th>
                    <th className="px-3 py-2.5 font-semibold uppercase">Phone</th>
                    <th className="px-3 py-2.5 font-semibold uppercase">Address</th>
                    <th className="px-3 py-2.5 font-semibold uppercase text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F3EFE6]">
                  {filtered.map((c) => (
                    <tr key={c.id} className="hover:bg-[#FAF8F3]/70">
                      <td className="px-3 py-2.5">
                        <p className="font-semibold text-[#1C2120]">{c.full_name}</p>
                        {c.email && (
                          <p className="text-[11px] text-[#5C6662]">{c.email}</p>
                        )}
                      </td>
                      <td className="px-3 py-2.5 font-mono text-[#1C2120]">{c.phone}</td>
                      <td className="px-3 py-2.5 text-[#5C6662]">
                        {c.delivery_address || "-"}
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => setEditingCustomer(c)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#E5DFD3] bg-white px-2.5 py-1 text-xs font-medium text-[#1C2120] hover:bg-[#FAF8F3]"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Edit</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </SurfaceCard>
      </div>
    </div>
  );
}