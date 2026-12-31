import { createClient } from "@/lib/supabase/server";
import type { AppRole, ProfileRow } from "@/types/database";

export type WorkerApprovalStatus = "pending" | "approved" | "rejected" | null;

export interface CurrentUserContext {
  isConfigured: boolean;
  userId: string | null;
  email: string | null;
  phone: string | null;
  profile: ProfileRow | null;
  role: AppRole | null;
  workerApprovalStatus: WorkerApprovalStatus;
}

export async function getCurrentUserContext(): Promise<CurrentUserContext> {
  const supabase = await createClient();

  if (!supabase) {
    return {
      isConfigured: false,
      userId: null,
      email: null,
      phone: null,
      profile: null,
      role: null,
      workerApprovalStatus: null,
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
      phone: null,
      profile: null,
      role: null,
      workerApprovalStatus: null,
    };
  }

  const [{ data: profile }, { data: workerReq }] = await Promise.all([
    supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .maybeSingle<ProfileRow>(),
    supabase
      .from("worker_access_requests")
      .select("status, phone")
      .eq("user_id", user.id)
      .maybeSingle<{ status: string; phone: string }>(),
  ]);

  const rawRole = profile?.role
    ? (String(profile.role).trim().toLowerCase() as AppRole)
    : null;

  const normalizedApproval: WorkerApprovalStatus =
    workerReq?.status === "pending" ||
    workerReq?.status === "approved" ||
    workerReq?.status === "rejected"
      ? workerReq.status
      : null;

  // is_active is owner-controlled and matches the database is_staff() check.
  const isUnapprovedWorker = rawRole === "worker" && !profile?.is_active;

  if (isUnapprovedWorker) {
    return {
      isConfigured: true,
      userId: user.id,
      email: user.email ?? null,
      phone: workerReq?.phone ?? profile?.phone ?? user.phone ?? null,
      profile: profile ?? null,
      role: null,
      workerApprovalStatus: normalizedApproval ?? "pending",
    };
  }

  const activeProfile = profile && profile.is_active ? profile : null;
  const normalizedRole = activeProfile?.role
    ? (String(activeProfile.role).trim().toLowerCase() as AppRole)
    : null;

  return {
    isConfigured: true,
    userId: user.id,
    email: user.email ?? null,
    phone: activeProfile?.phone ?? workerReq?.phone ?? user.phone ?? null,
    profile: activeProfile,
    role: normalizedRole,
    workerApprovalStatus: normalizedApproval,
  };
}

export function canAccessStaffWorkspace(role: AppRole | null): boolean {
  return role === "owner" || role === "worker";
}

export function isOwnerRole(role: AppRole | null): boolean {
  return role === "owner";
}