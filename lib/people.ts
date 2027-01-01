import type { SupabaseClient } from "@supabase/supabase-js";

export const PAGE_SIZE = 25;
export type PeopleList = "team" | "former" | "pending" | "customers" | "archived";

export interface PeoplePage<T> {
  rows: T[];
  total: number;
  page: number;
  error: string | null;
}

export function firstParam(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

export function pageParam(value: string | string[] | undefined): number {
  const n = Number.parseInt(firstParam(value), 10);
  return Number.isFinite(n) && n > 0 ? Math.min(n, 100000) : 1;
}

export async function fetchPeople<T>(
  supabase: SupabaseClient,
  list: PeopleList,
  { query = "", status = "all", page = 1 } = {}
): Promise<PeoplePage<T>> {
  const load = (p: number) =>
    supabase.rpc("search_people", {
      p_list: list,
      p_query: query,
      p_status: status,
      p_limit: PAGE_SIZE,
      p_offset: (p - 1) * PAGE_SIZE,
    });

  let current = page;
  let { data, error } = await load(current);
  let result = data as { rows: T[]; total: number } | null;

  // A removal can empty the last page: step back to the new last page.
  if (result && result.rows.length === 0 && result.total > 0 && current > 1) {
    current = Math.ceil(result.total / PAGE_SIZE);
    ({ data, error } = await load(current));
    result = data as { rows: T[]; total: number } | null;
  }

  return {
    rows: result?.rows ?? [],
    total: result?.total ?? 0,
    page: current,
    error: error?.message ?? null,
  };
}
