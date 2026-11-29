import Image from "next/image";
import type { ReactNode } from "react";
import { BubbleCashLogo } from "@/components/brand/BubbleCashLogo";

export function AuthBackdrop({ children }: { children: ReactNode }) {
  return (
    <div className="relative min-h-screen overflow-hidden">
      <Image
        src="/assets/backgrounds/forest-auth.webp"
        alt=""
        fill
        priority
        className="object-cover"
        sizes="100vw"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-[#1a0a2e]/40 via-[#0c0618]/55 to-[#0c0618]/90" />
      <div className="relative mx-auto flex min-h-screen max-w-md flex-col items-center px-4 py-8">
        <BubbleCashLogo href="/" size="lg" className="mb-6 drop-shadow-lg" />
        {children}
      </div>
    </div>
  );
}