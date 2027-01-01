"use client";

import React, { useActionState, useState } from "react";
import Form from "next/form";
import Link from "next/link";
import { Search, Users } from "lucide-react";
import { Pager } from "@/components/ui/Pager";
import type { PeoplePage } from "@/lib/people";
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
  tab,
  removed,
  query,
  status,
  main,
  pending,
  counts,
  countsUnavailable,
}: {
  currentUserId: string | null;
  tab: "workers" | "customers";
  removed: boolean;
  query: string;
  status: string;
  main: PeoplePage<WorkerProfileRow | CustomerRow>;
  pending: PeoplePage<WorkerAccessRequestRow>;
  counts: { workers: number; approved: number; customers: number };
  countsUnavailable: boolean;
}) {
  const [target, setTarget] = useState<ConfirmTarget | null>(null);
  const [notice, setNotice] = useState("");
  const count = (n: number) => (countsUnavailable ? "–" : String(n));
  const params = { tab, q: query, status, ...(removed ? { view: "removed" } : {}) };

  function ask(intent: ConfirmTarget["intent"], id: string, name: string, detail: string) {
    setNotice("");
    setTarget({ intent, id, name, detail });
  }
  function done(message: string) {
    setTarget(null);
    setNotice(message);
  }

  const stats = [
    ["Total workers", counts.workers],
    ["Approved", counts.approved],
    ["Pending approval", pending.total],
    ["Customers", counts.customers],
  ] as const;

  const empty = (
    <EmptyStateBox
      icon={Users}
      title={query || status !== "all" ? "No matches" : "Nothing here yet"}
      description={query || status !== "all" ? "Clear the search or status filter." : "People will appear here."}
      minHeightClass="min-h-40"
    />
  );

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
          <Link
            key={key}
            href={`/workers?tab=${key}`}
            aria-current={tab === key ? "page" : undefined}
            className={`rounded-lg px-3 py-2.5 text-center text-sm font-semibold ${
              tab === key ? "bg-[#0B3B2E] text-white" : "text-[#1C2120]"
            }`}
          >
            {key === "workers"
              ? `Workers (${count(counts.workers)})${pending.total ? ` · ${pending.total} pending` : ""}`
              : `Customers (${count(counts.customers)})`}
          </Link>
        ))}
      </div>

      {notice && (
        <p role="status" className="rounded-xl bg-emerald-100 px-4 py-3 text-xs font-medium text-emerald-900">
          {notice}
        </p>
      )}

      {tab === "workers" && pending.total > 0 && (
        <SurfaceCard className="space-y-3">
          <h2 className="text-base font-semibold text-[#1C2120]">Waiting for your approval ({pending.total})</h2>
          {pending.rows.map((request) => (
            <PendingRequestCard key={request.id} request={request} onDone={setNotice} />
          ))}
          <Pager path="/workers" params={params} pageKey="pp" page={pending.page} total={pending.total} />
        </SurfaceCard>
      )}

      <Form key={`${query}-${status}`} action="/workers" className="flex flex-wrap gap-3">
        <input type="hidden" name="tab" value={tab} />
        {removed && <input type="hidden" name="view" value="removed" />}
        <label className="flex min-w-48 flex-1 items-center gap-2 rounded-xl border border-[#E5DFD3] bg-white px-3.5 py-2">
          <Search className="h-4 w-4 text-[#5C6662]" aria-hidden="true" />
          <input
            type="search"
            name="q"
            aria-label={`Search ${tab}`}
            defaultValue={query}
            placeholder="Search by name or phone..."
            className="w-full bg-transparent text-xs text-[#1C2120] focus:outline-none"
          />
        </label>
        {tab === "workers" && !removed && (
          <select
            name="status"
            aria-label="Filter team by status"
            defaultValue={status}
            className="rounded-xl border border-[#E5DFD3] bg-white px-3.5 py-2 text-xs text-[#1C2120]"
          >
            <option value="all">All statuses</option>
            <option value="active">Active only</option>
            <option value="inactive">Inactive only</option>
          </select>
        )}
        <button type="submit" className={PRIMARY}>Search</button>
      </Form>

      <SurfaceCard className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-[#1C2120]">
            {tab === "workers"
              ? removed ? "Former workers" : "Workers and owners"
              : removed ? "Archived customers" : "Customers"} ({main.total})
          </h2>
          <Link
            href={`/workers?tab=${tab}${removed ? "" : "&view=removed"}`}
            className="text-xs font-semibold text-[#0B3B2E] underline"
          >
            {removed ? "Back to current" : tab === "workers" ? "Show former workers" : "Show archived"}
          </Link>
        </div>

        {main.rows.length === 0 && empty}

        {tab === "workers" &&
          (main.rows as WorkerProfileRow[]).map((w) =>
            removed ? (
              <PersonLine
                key={w.id}
                name={w.full_name}
                detail={w.phone ?? "no phone"}
                action="Restore"
                onClick={() => ask("restore_worker", w.id, w.full_name, w.phone ?? "no phone")}
              />
            ) : (
              <WorkerRowEditor
                key={w.id}
                worker={w}
                isSelf={w.id === currentUserId}
                onRemove={() => ask("offboard_worker", w.id, w.full_name, `Worker · ${w.phone ?? "no phone"}`)}
              />
            )
          )}

        {tab === "customers" &&
          (main.rows as CustomerRow[]).map((c) => (
            <PersonLine
              key={c.id}
              name={c.full_name}
              detail={`${c.phone}${c.user_id ? " · has app login" : ""}`}
              action={removed ? "Restore" : "Remove"}
              onClick={() =>
                ask(removed ? "restore_customer" : "remove_customer", c.id, c.full_name, `Customer · ${c.phone}`)
              }
            />
          ))}

        <Pager path="/workers" params={params} page={main.page} total={main.total} />
      </SurfaceCard>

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
