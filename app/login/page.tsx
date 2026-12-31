import { PhoneOtpLogin } from "@/components/auth/PhoneOtpLogin";

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-zinc-950 px-4 py-12">
      <PhoneOtpLogin />
    </main>
  );
}