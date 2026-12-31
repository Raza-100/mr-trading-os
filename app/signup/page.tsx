import { redirect } from "next/navigation";

// Public email signup is removed: owners are created in Supabase, everyone else uses phone OTP.
export default function SignupPage() {
  redirect("/login");
}
