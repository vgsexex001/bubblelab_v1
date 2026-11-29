"use client";

import { BubbleCashLogo } from "@/components/brand/BubbleCashLogo";
import { centsToBRLDisplay } from "@/lib/utils/paymentUtils";
import { useGameStore } from "@/stores/gameStore";
import { SoundSettings } from "@/components/shell/SoundSettings";
import { useUserContext } from "@/components/providers/UserProvider";

export function AppHeader() {
  const balanceCents = useGameStore((s) => s.balanceCents);
  const { profile, user } = useUserContext();

  const initial =
    profile?.username?.[0]?.toUpperCase() ??
    user?.email?.[0]?.toUpperCase() ??
    "T";

  return (
    <header className="flex items-center justify-between gap-3 px-4 py-3">
      <BubbleCashLogo size="md" href="/play" />
      <div className="text-center">
        <p className="text-[10px] uppercase tracking-widest text-violet-300/60">Saldo</p>
        <p className="text-lg font-black text-magic-money drop-shadow-[0_0_12px_rgba(74,222,128,0.35)]">
          {centsToBRLDisplay(balanceCents)}
        </p>
      </div>
      <div className="flex items-center gap-2">
        <SoundSettings />
        <div
          className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-cyan-500 to-blue-600 text-sm font-bold text-white"
          title={profile?.username ?? user?.email ?? "Conta"}
        >
          {initial}
        </div>
      </div>
    </header>
  );
}