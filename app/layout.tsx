import React, { Suspense } from "react";
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { connection } from "next/server";
import "./globals.css";
import { AppShell } from "@/components/AppShell";
import { getCurrentUserContext } from "@/lib/auth/session";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "MR Trading Co. - Retail OS",
  description:
    "Your neighborhood store. Now smarter. Retail management and commerce foundation for MR Trading Co.",
};

async function SessionAppShell({ children }: { children: React.ReactNode }) {
  await connection();
  const userContext = await getCurrentUserContext();
  return <AppShell userContext={userContext}>{children}</AppShell>;
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} font-sans antialiased`}
      >
        <Suspense
          fallback={
            <div className="min-h-screen bg-[#FAF8F3] text-[#1C2120] p-6 text-sm">
              Loading MR Trading Co. Retail OS...
            </div>
          }
        >
          <SessionAppShell>{children}</SessionAppShell>
        </Suspense>
      </body>
    </html>
  );
}
