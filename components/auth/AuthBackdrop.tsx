import Image from "next/image";
import type { ReactNode } from "react";
import { BubbleCashLogo } from "@/components/brand/BubbleCashLogo";

export function AuthBackdrop({
  children,
  visualCompareId,
}: {
  children: ReactNode;
  visualCompareId?: string;
}) {
  return (
    <div className="relative min-h-dvh overflow-hidden bg-[#0c0618]">
      <Image
        src="/assets/backgrounds/night-forest.svg"
        unoptimized
        alt=""
        fill
        priority
        className="object-cover object-top"
        sizes="100vw"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-[#1a0a2e]/20 via-transparent to-[#0c0618]/90" />
      <div
        className="relative mx-auto flex min-h-dvh w-full max-w-[390px] flex-col items-center px-4 pb-6 pt-4"
        data-visual={visualCompareId}
      >
        <BubbleCashLogo href="/" size="hero" className="mb-2 w-[min(80vw,270px)] drop-shadow-[0_10px_28px_rgba(124,58,237,0.5)]" />
        {children}
      </div>
    </div>
  );
}