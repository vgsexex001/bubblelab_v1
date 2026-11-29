import type { ReactNode } from "react";

export function MagicCard({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`glass-card glow-border rounded-3xl p-5 sm:p-6 ${className}`}>{children}</div>
  );
}