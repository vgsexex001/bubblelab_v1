import type { ReactNode } from "react";
import { BubbleCashLogo } from "@/components/brand/BubbleCashLogo";

export function AuthBackdrop({ children }: { children: ReactNode }) {
  return (
    <div className="forest-bg relative min-h-screen overflow-hidden px-4 py-8">
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
        <div className="absolute -left-8 bottom-24 h-28 w-28 rounded-full bg-purple-500/20 blur-2xl" />
        <div className="absolute right-0 top-32 h-40 w-40 rounded-full bg-cyan-500/10 blur-3xl" />
        <div className="absolute bottom-8 left-6 text-4xl opacity-40">⚗️</div>
        <div className="absolute bottom-12 right-8 text-4xl opacity-50">🧪</div>
      </div>
      <div className="relative mx-auto flex max-w-md flex-col items-center">
        <BubbleCashLogo href="/" size="lg" className="mb-6" />
        {children}
      </div>
    </div>
  );
}