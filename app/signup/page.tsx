import { AuthForm } from "@/components/auth/AuthForm";

export default function SignupPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-zinc-950 px-4 py-12">
      <AuthForm mode="signup" />
    </main>
  );
}
