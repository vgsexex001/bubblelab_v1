import type { HTMLAttributes, ReactNode } from "react";

export function MagicCard({
  children,
  className = "",
  ...rest
}: {
  children: ReactNode;
  className?: string;
} & HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={`glass-card glow-border rounded-3xl p-5 sm:p-6 ${className}`} {...rest}>
      {children}
    </div>
  );
}