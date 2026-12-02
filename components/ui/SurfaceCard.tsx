import React from "react";

interface SurfaceCardProps {
  children: React.ReactNode;
  className?: string;
}

export function SurfaceCard({ children, className = "" }: SurfaceCardProps) {
  return (
    <div
      className={`rounded-2xl border border-[#E5DFD3] bg-white p-5 shadow-xs sm:p-6 ${className}`}
    >
      {children}
    </div>
  );
}
