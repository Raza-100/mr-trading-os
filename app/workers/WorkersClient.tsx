"use client";

import React, { useActionState, useMemo, useState } from "react";
import { Search, Users, ShieldCheck, Check, X } from "lucide-react";
import { SurfaceCard } from "@/components/ui/SurfaceCard";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { EmptyStateBox } from "@/components/ui/EmptyStateBox";
import {
  setWorkerRequestStatusAction,
  updateWorkerAction,
  type WorkerActionState,
} from "./actions";

export interface WorkerProfileRow {
  id: string;
  full_name: string;
  role: string;
  phone: string | null;
  is_active: boolean;
  assigned_task: string | null;
  created_at: string;
}

export interface WorkerAccessRequestRow {
  id: string;
  user_id: string;
  phone: string;
  full_name: string | null;
  status: string;
  requested_at: string;
}

const INITIAL_STATE: WorkerActionState = { ok: false, message: "" };

function PendingRequestCard({
  reqItem,
  canApproveRequests,
}: {
  reqItem: WorkerAccessRequestRow;
  canApproveRequests: boolean;
}) {
  const [state, formAction, isPending] = useActionState(
    setWorkerRequestStatusAction,
    INITIAL_STATE
  );

  return (
    <div className="rounded-xl border border-amber-300/70 bg-amber-50/50 p-4 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-[#1C2120]">
              {reqItem.full_name || "Phone-Verified Worker"}
            </span>
            <StatusBadge label="PENDING APPROVAL" tone="gold" />
          </div>
          <p className="mt-1 font-mono text-xs text-[#1C2120]">{reqItem.phone}</p>
        </div>

        {canApproveRequests ? (
          <div className="flex items-center gap-2">
            <form action={formAction}>
              <input type="hidden" name="request_id" value={reqItem.id} />
              <input type="hidden" name="phone" value={reqItem.phone} />
              <input type="hidden" name="decision" value="approved" />
              <button
                type="submit"
                disabled={isPending}
                className="inline-flex items-center gap-1 rounded-xl bg-[#0B3B2E] px-3 py-2 text-xs font-semibold text-white hover:bg-[#092F24] disabled:opacity-50"
              >
                <Check className="h-3.5 w-3.5" />
                <span>{isPending ? "Saving..." : "Approve"}</span>
              </button>
            </form>

            <form action={formAction}>
              <input type="hidden" name="request_id" value={reqItem.id} />
              <input type="hidden" name="phone" value={reqItem.phone} />
              <input type="hidden" name="decision" value="rejected" />
              <button
                type="submit"
                disabled={isPending}
                className="inline-flex items-center gap-1 rounded-xl border border-red-300 bg-white px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
              >
                <X className="h-3.5 w-3.5" />
                <span>Reject</span>
              </button>
            </form>
          </div>
        ) : (
          <span className="text-[11px] font-medium text-[#5C6662]">
            Owner approval required
          </span>
        )}
      </div>

      {state.message && (
        <p
          className={`mt-2.5 rounded-lg px-3 py-1.5 text-[11px] font-medium ${
            state.ok ? "bg-emerald-100 text-emerald-900" : "bg-red-100 text-red-900"
          }`}
        >
          {state.message}
        </p>
      )}
    </div>
  );
}

function WorkerRowEditor({ worker }: { worker: WorkerProfileRow }) {
  const [state, formAction, isPending] = useActionState(
    updateWorkerAction,
    INITIAL_STATE
  );

  return (
    <form
      action={formAction}
      className="rounded-xl border border-[#E5DFD3] bg-[#FAF8F3]/60 p-4 text-xs"
    >
      <input type="hidden" name="worker_id" value={worker.id} />

      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5DFD3] pb-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-[#1C2120]">
              {worker.full_name}
            </span>
            <StatusBadge
              label={worker.role.toUpperCase()}
              tone={worker.role.toLowerCase() === "owner" ? "gold" : "neutral"}
            />
            <StatusBadge
              label={worker.is_active ? "ACTIVE" : "INACTIVE"}
              tone="neutral"
            />
          </div>
          <p className="mt-0.5 font-mono text-[11px] text-[#5C6662]">
            ID: {worker.id}
          </p>
        </div>

        <button
          type="submit"
          disabled={isPending}
          className="rounded-xl bg-[#0B3B2E] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#092F24] disabled:opacity-50"
        >
          {isPending ? "Saving..." : "Save Changes"}
        </button>
      </div>

      {state.message && (
        <div
          className={`mt-3 rounded-lg border px-3 py-2 text-[11px] font-medium ${
            state.ok
              ? "border-emerald-200 bg-emerald-50 text-emerald-900"
              : "border-red-200 bg-red-50 text-red-900"
          }`}
        >
          {state.message}
        </div>
      )}

      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label className="block text-[11px] font-semibold text-[#1C2120]">
            Role
          </label>
          <select
            name="role"
            defaultValue={worker.role.toLowerCase()}
            className="mt-1 w-full rounded-xl border border-[#E5DFD3] bg-white px-3 py-2 text-xs text-[#1C2120]"
          >
            {worker.role === "owner" && <option value="owner">owner</option>}
            <option value="worker">worker</option>
            <option value="customer">customer</option>
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-[#1C2120]">
            Phone
          </label>
          <input
            name="phone"
            type="text"
            defaultValue={worker.phone ?? ""}
            placeholder="+91 98450..."
            className="mt-1 w-full rounded-xl border border-[#E5DFD3] bg-white px-3 py-2 text-xs text-[#1C2120]"
          />
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-[#1C2120]">
            Assigned Task
          </label>
          <input
            name="assigned_task"
            type="text"
            defaultValue={worker.assigned_task ?? ""}
            placeholder="e.g. Counter POS, Stock Count"
            className="mt-1 w-full rounded-xl border border-[#E5DFD3] bg-white px-3 py-2 text-xs text-[#1C2120]"
          />
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-[#1C2120]">
            Account Status
          </label>
          <select
            name="is_active"
            defaultValue={worker.is_active ? "true" : "false"}
            className="mt-1 w-full rounded-xl border border-[#E5DFD3] bg-white px-3 py-2 text-xs text-[#1C2120]"
          >
            <option value="true">Active</option>
            <option value="false">Inactive</option>
          </select>
        </div>
      </div>
    </form>
  );
}

export function WorkersClient({
  workers,
  pendingRequests = [],
  canApproveRequests = false,
}: {
  workers: WorkerProfileRow[];
  pendingRequests?: WorkerAccessRequestRow[];
  canApproveRequests?: boolean;
}) {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return workers.filter((w) => {
      if (statusFilter === "ACTIVE" && !w.is_active) return false;
      if (statusFilter === "INACTIVE" && w.is_active) return false;
      if (!q) return true;
      return (
        w.full_name.toLowerCase().includes(q) ||
        w.role.toLowerCase().includes(q) ||
        (w.phone ?? "").toLowerCase().includes(q) ||
        (w.assigned_task ?? "").toLowerCase().includes(q)
      );
    });
  }, [workers, query, statusFilter]);

  const activeCount = useMemo(
    () => workers.filter((w) => w.is_active).length,
    [workers]
  );

  return (
    <div className="space-y-6">
      {pendingRequests.length > 0 && (
        <SurfaceCard className="space-y-3">
          <div className="flex items-center justify-between border-b border-[#F3EFE6] pb-3">
            <div>
              <h2 className="text-base font-semibold text-[#1C2120]">
                Pending Worker Authorization Requests
              </h2>
              <p className="text-xs text-[#5C6662]">
                Workers who verified their phone via OTP and are waiting for owner approval
              </p>
            </div>
            <StatusBadge label={`${pendingRequests.length} pending`} tone="gold" />
          </div>

          <div className="space-y-3">
            {pendingRequests.map((reqItem) => (
              <PendingRequestCard
                key={reqItem.id}
                reqItem={reqItem}
                canApproveRequests={canApproveRequests}
              />
            ))}
          </div>
        </SurfaceCard>
      )}

      <SurfaceCard className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F3EFE6] pb-3">
          <div>
            <h2 className="text-base font-semibold text-[#1C2120]">
              Team & Staff Profiles
            </h2>
            <p className="text-xs text-[#5C6662]">
              Manage roles, assigned tasks, phone numbers, and active status from{" "}
              <code className="font-mono">public.profiles</code>
            </p>
          </div>
          <div className="flex items-center gap-2">
            <StatusBadge label={`${activeCount} active`} tone="gold" />
            <StatusBadge label={`${workers.length} total`} tone="neutral" />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <label className="flex items-center gap-2 rounded-xl border border-[#E5DFD3] bg-[#FAF8F3] px-3.5 py-2 text-xs text-[#1C2120] sm:col-span-2">
            <Search className="h-4 w-4 shrink-0 text-[#5C6662]" aria-hidden="true" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by name, role, phone, or assigned task..."
              className="w-full bg-transparent text-xs text-[#1C2120] placeholder:text-[#5C6662] focus:outline-none"
            />
          </label>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter workers by status"
            className="rounded-xl border border-[#E5DFD3] bg-[#FAF8F3] px-3.5 py-2 text-xs text-[#1C2120] focus:outline-none"
          >
            <option value="ALL">All Statuses</option>
            <option value="ACTIVE">Active Only</option>
            <option value="INACTIVE">Inactive Only</option>
          </select>
        </div>

        <div className="flex items-start gap-2.5 rounded-xl border border-[#E5DFD3] bg-[#FAF8F3] px-3.5 py-2.5 text-[11px] text-[#5C6662]">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#0B3B2E]" />
          <span>
            Customers sign in via phone + OTP for immediate access; workers sign in via phone + OTP
            and wait for owner approval above before entering store routes.
          </span>
        </div>

        {filtered.length === 0 ? (
          <EmptyStateBox
            icon={Users}
            title={
              workers.length === 0
                ? "No Worker Profiles Found"
                : "No Matching Team Members"
            }
            description={
              workers.length === 0
                ? "Authenticated users with rows in public.profiles will appear here."
                : "Try clearing or changing your search or status filter."
            }
            minHeightClass="min-h-40"
          />
        ) : (
          <div className="space-y-3">
            {filtered.map((worker) => (
              <WorkerRowEditor key={worker.id} worker={worker} />
            ))}
          </div>
        )}
      </SurfaceCard>
    </div>
  );
}