"use client";

import { createBrowserClient } from "@supabase/ssr";
import { getSupabaseEnvConfig } from "./config";

export function createClient() {
  const env = getSupabaseEnvConfig();
  if (!env) {
    return null;
  }

  return createBrowserClient(env.url, env.anonKey);
}
