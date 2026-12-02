import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import type { AppRole, ProfileRow } from "@/types/database";

export interface CurrentUserContext {
  isConfigured: boolean;
  userId: string | null;
  email: string | null;
  profile: ProfileRow | null;
  role: AppRole | null;
}

export async function getCurrentUserContext(): Promise<CurrentUserContext> {
  await connection();
  const supabase = await createClient();

  if (!supabase) {
    return {
      isConfigured: false,
      userId: null,
      email: null,
      profile: null,
      role: null,
    };
  }

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return {
      isConfigured: true,
      userId: null,
      email: null,
      profile: null,
      role: null,
    };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle<ProfileRow>();

  const activeProfile = profile && profile.is_active ? profile : null;

  return {
    isConfigured: true,
    userId: user.id,
    email: user.email ?? null,
    profile: activeProfile,
    role: activeProfile?.role ?? null,
  };
}

export function canAccessStaffWorkspace(role: AppRole | null): boolean {
  return role === "owner" || role === "worker";
}

export function isOwnerRole(role: AppRole | null): boolean {
  return role === "owner";
}
