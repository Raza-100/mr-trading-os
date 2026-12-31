import Link from "next/link";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { Clock, ShieldAlert } from "lucide-react";
import { getCurrentUserContext } from "@/lib/auth/session";
import { SignOutButton } from "@/components/auth/SignOutButton";

export default async function PendingApprovalPage() {
  await connection();
  const ctx = await getCurrentUserContext();

  if (!ctx.userId) {
    redirect("/login");
  }

  if (ctx.role === "owner" || ctx.role === "worker") {
    redirect("/");
  }

  if (ctx.role === "customer") {
    redirect("/");
  }

  // "approved" here means the owner later switched the account off.
  const isRejected =
    ctx.workerApprovalStatus === "rejected" || ctx.workerApprovalStatus === "approved";

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#FAF8F3] px-4 py-12 text-[#1C2120]">
      <div className="w-full max-w-md rounded-2xl border border-[#E5DFD3] bg-white p-7 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
            {isRejected ? (
              <ShieldAlert className="h-5 w-5" />
            ) : (
              <Clock className="h-5 w-5" />
            )}
          </div>
          <div>
            <p className="text-xs font-semibold tracking-wider text-[#0B3B2E] uppercase">
              MR Trading Co. — Worker Access
            </p>
            <h1 className="text-lg font-semibold text-[#1C2120]">
              {isRejected
                ? "Worker Access Not Approved"
                : "Awaiting Owner Authorization"}
            </h1>
          </div>
        </div>

        <p className="mt-4 text-xs leading-relaxed text-[#5C6662]">
          {isRejected
            ? "Your phone number was verified, but the owner has not approved worker access for this account."
            : "Your phone number is verified via OTP. Your worker access request is now waiting in the Owner Dashboard for approval before you can open store operations."}
        </p>

        <div className="mt-4 rounded-xl border border-[#E5DFD3] bg-[#FAF8F3] p-3.5 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-[#5C6662]">Verified Phone</span>
            <span className="font-mono font-semibold text-[#1C2120]">
              {ctx.phone || "Verified"}
            </span>
          </div>
          <div className="mt-2 flex items-center justify-between">
            <span className="text-[#5C6662]">Approval Status</span>
            <span className="font-semibold uppercase text-amber-800">
              {ctx.workerApprovalStatus ?? "pending"}
            </span>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-between gap-3">
          <Link
            href="/pending-approval"
            className="rounded-xl bg-[#0B3B2E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#092F24]"
          >
            Refresh Status
          </Link>
          <SignOutButton />
        </div>
      </div>
    </main>
  );
}