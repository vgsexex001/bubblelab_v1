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
    <div className="relative min-h-screen overflow-hidden">
      <Image
        src="/assets/backgrounds/forest-auth.webp"
        alt=""
        fill
        priority
        className="object-cover object-top"
        sizes="100vw"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-[#1a0a2e]/35 via-[#0c0618]/50 to-[#0c0618]/88" />
      <div
        className="relative mx-auto flex min-h-screen max-w-md flex-col items-center px-4 pb-8 pt-6"
        data-visual={visualCompareId}
      >
        <BubbleCashLogo href="/" size="hero" className="mb-4 w-[min(88vw,300px)] drop-shadow-[0_8px_24px_rgba(124,58,237,0.45)]" />
        {children}
      </div>
    </div>
  );
}