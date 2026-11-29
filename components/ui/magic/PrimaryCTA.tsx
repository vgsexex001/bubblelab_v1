import type { ButtonHTMLAttributes, ReactNode } from "react";

interface PrimaryCTAProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  variant?: "green" | "purple";
}

export function PrimaryCTA({
  children,
  className = "",
  variant = "green",
  ...props
}: PrimaryCTAProps) {
  const styles =
    variant === "green"
      ? "bg-magic-cta text-black cta-glow hover:brightness-110 active:scale-[0.98]"
      : "bg-gradient-to-r from-violet-600 to-fuchsia-500 text-white hover:brightness-110 active:scale-[0.98]";

  return (
    <button
      type="button"
      className={`w-full rounded-full px-6 py-3.5 text-center text-sm font-extrabold uppercase tracking-wide transition ${styles} disabled:opacity-50 ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}