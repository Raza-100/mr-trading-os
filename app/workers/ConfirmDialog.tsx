"use client";

import { useActionState, useCallback } from "react";
import { peopleAction, type WorkerActionState } from "./actions";

export interface ConfirmTarget {
  intent: "offboard_worker" | "restore_worker" | "remove_customer" | "restore_customer";
  id: string;
  name: string;
  detail: string;
}

const COPY: Record<ConfirmTarget["intent"], { title: string; body: string; button: string }> = {
  offboard_worker: {
    title: "Remove this worker?",
    body: "Store access stops immediately. Past bills and stock entries stay. Their login is not deleted, and you can restore them later.",
    button: "Yes, remove worker",
  },
  restore_worker: {
    title: "Restore this worker?",
    body: "They get worker access to the store again.",
    button: "Yes, restore",
  },
  remove_customer: {
    title: "Remove this customer?",
    body: "With past bills or orders, the record is archived: hidden from lists and billing, history kept, and they can still see their own bills. Without any, it is permanently deleted. Their login is not deleted, so signing in again can create a new record.",
    button: "Yes, remove customer",
  },
  restore_customer: {
    title: "Restore this customer?",
    body: "They appear in the customer list and billing again.",
    button: "Yes, restore",
  },
};

export function ConfirmDialog({
  target,
  onClose,
  onDone,
}: {
  target: ConfirmTarget;
  onClose: () => void;
  onDone: (message: string) => void;
}) {
  const [state, formAction, isPending] = useActionState(
    async (prev: WorkerActionState, formData: FormData) => {
      const result = await peopleAction(prev, formData);
      if (result.ok) onDone(result.message);
      return result;
    },
    { ok: false, message: "" }
  );
  const open = useCallback((node: HTMLDialogElement | null) => {
    if (node && !node.open) node.showModal();
  }, []);
  const copy = COPY[target.intent];

  return (
    <dialog
      ref={open}
      aria-labelledby="confirm-title"
      onCancel={(e) => {
        e.preventDefault();
        if (!isPending) onClose();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-2xl border border-[#E5DFD3] bg-white p-5 text-[#1C2120] backdrop:bg-black/50"
    >
      <h2 id="confirm-title" className="text-base font-semibold">
        {copy.title}
      </h2>
      <p className="mt-3 text-sm font-semibold">{target.name}</p>
      <p className="font-mono text-xs text-[#5C6662]">{target.detail}</p>
      <p className="mt-3 text-xs leading-relaxed text-[#5C6662]">{copy.body}</p>

      {state.message && !state.ok && (
        <p role="alert" className="mt-3 rounded-lg bg-red-100 px-3 py-2 text-xs text-red-900">
          {state.message}
        </p>
      )}

      <form action={formAction} className="mt-5 flex justify-end gap-2">
        <input type="hidden" name="intent" value={target.intent} />
        <input type="hidden" name="id" value={target.id} />
        <input type="hidden" name="name" value={target.name} />
        <button
          type="button"
          autoFocus
          onClick={onClose}
          disabled={isPending}
          className="rounded-xl border border-[#E5DFD3] px-4 py-2.5 text-xs font-semibold disabled:opacity-50"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isPending}
          className={`rounded-xl px-4 py-2.5 text-xs font-semibold text-white disabled:opacity-50 ${
            target.intent.startsWith("restore") ? "bg-[#0B3B2E]" : "bg-red-700"
          }`}
        >
          {isPending ? "Please wait..." : copy.button}
        </button>
      </form>
    </dialog>
  );
}
