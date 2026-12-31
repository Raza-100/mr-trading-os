"use client";

import React, { useActionState, useState } from "react";
import { Search, Users } from "lucide-react";
import { SurfaceCard } from "@/components/ui/SurfaceCard";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { EmptyStateBox } from "@/components/ui/EmptyStateBox";
import {
  setWorkerRequestStatusAction,
  updateWorkerAction,
  type WorkerActionState,
} from "./actions";
import { ConfirmDialog, type ConfirmTarget } from "./ConfirmDialog";

export interface WorkerProfileRow {
  id: string;
  full_name: string;
  role: string;
  phone: string | null;
  is_active: boolean;
  assigned_task: string | null;
  offboarded_at: string | null;
}

export interface WorkerAccessRequestRow {
  id: string;
  user_id: string;
  phone: string;
  full_name: string | null;
}

export interface CustomerRow {
  id: string;
  full_name: string;
  phone: string;
  user_id: string | null;
  archived_at: string | null;
}

const INITIAL_STATE: WorkerActionState = { ok: false, message: "" };
const INPUT =
  "mt-1 w-full rounded-xl border border-[#E5DFD3] bg-white px-3 py-2 text-xs text-[#1C2120]";
const PRIMARY =
  "rounded-xl bg-[#0B3B2E] px-3.5 py-2 text-xs font-semibold text-white disabled:opacity-50";
const DANGER =
  "rounded-xl border border-red-300 bg-white px-3.5 py-2 text-xs font-semibold text-red-700 disabled:opacity-50";
const ROW = "rounded-xl border border-[#E5DFD3] bg-[#FAF8F3]/60 p-4 text-xs";

/** Case-insensitive text match that also ignores spaces and +91 formatting in phones. */
function matches(query: string, ...fields: (string | null)[]): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const digits = /^[\d\s+-]+$/.test(q) ? q.replace(/\D/g, "") : "";
  return fields.some((field) => {
    const value = (field ?? "").toLowerCase();
    return value.includes(q) || (digits !== "" && value.replace(/\D/g, "").includes(digits));
  });
}

function PendingRequestCard({
  request,
  onDone,
}: {
  request: WorkerAccessRequestRow;
  onDone: (message: string) => void;
}) {
  const [state, formAction, isPending] = useActionState(
    async (prev: WorkerActionState, formData: FormData) => {
      const result = await setWorkerRequestStatusAction(prev, formData);
      if (result.ok) onDone(result.message);
      return result;
    },
    INITIAL_STATE
  );
  const name = request.full_name || "Phone-verified worker";

  return (
    <div className="rounded-xl border border-amber-300/70 bg-amber-50/50 p-4 text-xs">
      <form action={formAction} className="flex flex-wrap items-center justify-between gap-3">
        <input type="hidden" name="request_id" value={request.id} />
        <input type="hidden" name="name" value={name} />
        <div>
          <p className="text-sm font-semibold text-[#1C2120]">{name}</p>
          <p className="font-mono text-[#1C2120]">{request.phone}</p>
        </div>
        <div className="flex gap-2">
          <button type="submit" name="decision" value="approved" disabled={isPending} className={PRIMARY}>
            Approve
          </button>
          <button type="submit" name="decision" value="rejected" disabled={isPending} className={DANGER}>
            Reject
          </button>
        </div>
      </form>
      {state.message && !state.ok && (
        <p role="alert" className="mt-2 rounded-lg bg-red-100 px-3 py-1.5 text-red-900">
          {state.message}
        </p>
      )}
    </div>
  );
}

function WorkerRowEditor({
  worker,
  isSelf,
  onRemove,
}: {
  worker: WorkerProfileRow;
  isSelf: boolean;
  onRemove: () => void;
}) {
  const [state, formAction, isPending] = useActionState(updateWorkerAction, INITIAL_STATE);

  return (
    <form action={formAction} className={ROW}>
      <input type="hidden" name="worker_id" value={worker.id} />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-semibold text-[#1C2120]">{worker.full_name}</span>
          <StatusBadge label={worker.role.toUpperCase()} tone={worker.role === "owner" ? "gold" : "neutral"} />
          <StatusBadge label={worker.is_active ? "ACTIVE" : "INACTIVE"} tone="neutral" />
        </div>
        <div className="flex gap-2">
          <button type="submit" disabled={isPending} className={PRIMARY}>
            {isPending ? "Saving..." : "Save"}
          </button>
          {worker.role === "worker" && !isSelf && (
            <button type="button" onClick={onRemove} disabled={isPending} className={DANGER}>
              Remove
            </button>
          )}
        </div>
      </div>

      {state.message && (
        <p
          role="status"
          className={`mt-3 rounded-lg px-3 py-2 ${
            state.ok ? "bg-emerald-50 text-emerald-900" : "bg-red-50 text-red-900"
          }`}
        >
          {state.message}
        </p>
      )}

      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <label className="font-semibold text-[#1C2120]">
          Phone
          <input name="phone" type="tel" defaultValue={worker.phone ?? ""} className={INPUT} />
        </label>
        <label className="font-semibold text-[#1C2120]">
          Assigned task
          <input name="assigned_task" defaultValue={worker.assigned_task ?? ""} placeholder="e.g. Counter, Stock count" className={INPUT} />
        </label>
        <label className="font-semibold text-[#1C2120]">
          Account status
          <select
            key={String(worker.is_active)}
            name="is_active"
            defaultValue={String(worker.is_active)}
            className={INPUT}
          >
            <option value="true">Active</option>
            <option value="false">Inactive</option>
          </select>
        </label>
      </div>
    </form>
  );
}

function PersonLine({
  name,
  detail,
  action,
  onClick,
}: {
  name: string;
  detail: string;
  action: "Remove" | "Restore";
  onClick: () => void;
}) {
  return (
    <div className={`${ROW} flex items-center justify-between gap-3`}>
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold text-[#1C2120]">{name}</p>
        <p className="font-mono text-[#5C6662]">{detail}</p>
      </div>
      <button type="button" onClick={onClick} className={action === "Remove" ? DANGER : PRIMARY}>
        {action}
      </button>
    </div>
  );
}

export function WorkersClient({
  currentUserId,
  staff,
  pendingRequests,
  customers,
  archivedCustomers,
  customerTotal,
  countsUnavailable,
}: {
  currentUserId: string | null;
  staff: WorkerProfileRow[];
  pendingRequests: WorkerAccessRequestRow[];
  customers: CustomerRow[];
  archivedCustomers: CustomerRow[];
  customerTotal: number;
  countsUnavailable: boolean;
}) {
  const [tab, setTab] = useState<"workers" | "customers">("workers");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [target, setTarget] = useState<ConfirmTarget | null>(null);
  const [notice, setNotice] = useState("");

  // Pending people are listed only in the approval panel; owners are not counted as workers.
  const pendingIds = new Set(pendingRequests.map((r) => r.user_id));
  const team = staff.filter((w) => !w.offboarded_at && !pendingIds.has(w.id));
  const former = staff.filter((w) => w.offboarded_at);
  const workers = team.filter((w) => w.role === "worker");
  const approved = workers.filter((w) => w.is_active).length;

  const shownTeam = team.filter(
    (w) =>
      (statusFilter === "ALL" || w.is_active === (statusFilter === "ACTIVE")) &&
      matches(query, w.full_name, w.phone, w.assigned_task, w.role)
  );
  const shownCustomers = customers.filter((c) => matches(query, c.full_name, c.phone));
  const count = (n: number) => (countsUnavailable ? "–" : String(n));

  function ask(intent: ConfirmTarget["intent"], id: string, name: string, detail: string) {
    setNotice("");
    setTarget({ intent, id, name, detail });
  }
  function done(message: string) {
    setTarget(null);
    setNotice(message);
  }
  function switchTab(next: "workers" | "customers") {
    setTab(next);
    setQuery("");
  }

  const stats = [
    ["Total workers", workers.length + pendingRequests.length],
    ["Approved", approved],
    ["Pending approval", pendingRequests.length],
    ["Customers", customerTotal],
  ] as const;

  return (
    <div className="space-y-4">
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stats.map(([label, value]) => (
          <div key={label} className="rounded-xl border border-[#E5DFD3] bg-white p-3">
            <dt className="text-[11px] text-[#5C6662]">{label}</dt>
            <dd className="text-xl font-semibold text-[#1C2120]">{count(value)}</dd>
          </div>
        ))}
      </dl>

      <div className="grid grid-cols-2 gap-2 rounded-xl border border-[#E5DFD3] bg-white p-1">
        {(["workers", "customers"] as const).map((key) => (
          <button
            key={key}
            type="button"
            aria-pressed={tab === key}
            onClick={() => switchTab(key)}
            className={`rounded-lg px-3 py-2.5 text-sm font-semibold ${
              tab === key ? "bg-[#0B3B2E] text-white" : "text-[#1C2120]"
            }`}
          >
            {key === "workers"
              ? `Workers (${count(workers.length + pendingRequests.length)})${
                  pendingRequests.length ? ` · ${pendingRequests.length} pending` : ""
                }`
              : `Customers (${count(customerTotal)})`}
          </button>
        ))}
      </div>

      {notice && (
        <p role="status" className="rounded-xl bg-emerald-100 px-4 py-3 text-xs font-medium text-emerald-900">
          {notice}
        </p>
      )}

      <div className="flex flex-wrap gap-3">
        <label className="flex min-w-48 flex-1 items-center gap-2 rounded-xl border border-[#E5DFD3] bg-white px-3.5 py-2">
          <Search className="h-4 w-4 text-[#5C6662]" aria-hidden="true" />
          <input
            type="search"
            aria-label={`Search ${tab}`}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name or phone..."
            className="w-full bg-transparent text-xs text-[#1C2120] focus:outline-none"
          />
        </label>
        {tab === "workers" && (
          <select
            aria-label="Filter team by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-[#E5DFD3] bg-white px-3.5 py-2 text-xs text-[#1C2120]"
          >
            <option value="ALL">All statuses</option>
            <option value="ACTIVE">Active only</option>
            <option value="INACTIVE">Inactive only</option>
          </select>
        )}
      </div>

      {tab === "workers" ? (
        <>
          {pendingRequests.length > 0 && (
            <SurfaceCard className="space-y-3">
              <h2 className="text-base font-semibold text-[#1C2120]">
                Waiting for your approval ({pendingRequests.length})
              </h2>
              {pendingRequests.map((request) => (
                <PendingRequestCard key={request.id} request={request} onDone={setNotice} />
              ))}
            </SurfaceCard>
          )}

          <SurfaceCard className="space-y-3">
            <h2 className="text-base font-semibold text-[#1C2120]">Workers and owners</h2>
            {shownTeam.length === 0 ? (
              <EmptyStateBox
                icon={Users}
                title={team.length === 0 ? "No workers yet" : "No matching people"}
                description={
                  team.length === 0
                    ? "Workers ask for access from the Worker tab on the login page."
                    : "Clear the search or status filter."
                }
                minHeightClass="min-h-40"
              />
            ) : (
              shownTeam.map((worker) => (
                <WorkerRowEditor
                  key={worker.id}
                  worker={worker}
                  isSelf={worker.id === currentUserId}
                  onRemove={() =>
                    ask("offboard_worker", worker.id, worker.full_name, `Worker · ${worker.phone ?? "no phone"}`)
                  }
                />
              ))
            )}
          </SurfaceCard>

          {former.length > 0 && (
            <details className="rounded-xl border border-[#E5DFD3] bg-white p-4">
              <summary className="cursor-pointer text-sm font-semibold">Former workers ({former.length})</summary>
              <div className="mt-3 space-y-2">
                {former
                  .filter((w) => matches(query, w.full_name, w.phone))
                  .map((w) => (
                    <PersonLine
                      key={w.id}
                      name={w.full_name}
                      detail={w.phone ?? "no phone"}
                      action="Restore"
                      onClick={() => ask("restore_worker", w.id, w.full_name, w.phone ?? "no phone")}
                    />
                  ))}
              </div>
            </details>
          )}
        </>
      ) : (
        <>
          <SurfaceCard className="space-y-2">
            <h2 className="text-base font-semibold text-[#1C2120]">Customers</h2>
            {customerTotal > customers.length && (
              <p className="text-xs text-[#5C6662]">
                Showing {customers.length} of {customerTotal}. Search covers only these.
              </p>
            )}
            {shownCustomers.length === 0 ? (
              <EmptyStateBox
                icon={Users}
                title={customers.length === 0 ? "No customers yet" : "No matching customers"}
                description={
                  customers.length === 0
                    ? "Customers appear after phone sign-in or when added on the Customers page."
                    : "Clear the search."
                }
                minHeightClass="min-h-40"
              />
            ) : (
              shownCustomers.map((c) => (
                <PersonLine
                  key={c.id}
                  name={c.full_name}
                  detail={`${c.phone}${c.user_id ? " · has app login" : ""}`}
                  action="Remove"
                  onClick={() => ask("remove_customer", c.id, c.full_name, `Customer · ${c.phone}`)}
                />
              ))
            )}
          </SurfaceCard>

          {archivedCustomers.length > 0 && (
            <details className="rounded-xl border border-[#E5DFD3] bg-white p-4">
              <summary className="cursor-pointer text-sm font-semibold">
                Archived customers ({archivedCustomers.length})
              </summary>
              <div className="mt-3 space-y-2">
                {archivedCustomers
                  .filter((c) => matches(query, c.full_name, c.phone))
                  .map((c) => (
                    <PersonLine
                      key={c.id}
                      name={c.full_name}
                      detail={c.phone}
                      action="Restore"
                      onClick={() => ask("restore_customer", c.id, c.full_name, c.phone)}
                    />
                  ))}
              </div>
            </details>
          )}
        </>
      )}

      {target && (
        <ConfirmDialog
          key={`${target.intent}-${target.id}`}
          target={target}
          onClose={() => setTarget(null)}
          onDone={done}
        />
      )}
    </div>
  );
}
