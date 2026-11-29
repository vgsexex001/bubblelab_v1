"use client";

import { BubbleCashLogo } from "@/components/brand/BubbleCashLogo";
import { centsToBRLDisplay } from "@/lib/utils/paymentUtils";
import { useGameStore } from "@/stores/gameStore";
import { useUiStore } from "@/stores/uiStore";
import { useUserContext } from "@/components/providers/UserProvider";

export function AppHeader() {
  const balanceCents = useGameStore((s) => s.balanceCents);
  const soundEnabled = useUiStore((s) => s.soundEnabled);
  const setSoundEnabled = useUiStore((s) => s.setSoundEnabled);
  const { profile, user } = useUserContext();

  const initial =
    profile?.username?.[0]?.toUpperCase() ??
    user?.email?.[0]?.toUpperCase() ??
    "?";

  return (
    <header className="flex items-center justify-between gap-3 px-4 py-3">
      <BubbleCashLogo size="sm" />
      <div className="text-center">
        <p className="text-[10px] uppercase tracking-widest text-violet-300/60">Saldo</p>
        <p className="text-lg font-black text-magic-money drop-shadow-[0_0_12px_rgba(74,222,128,0.35)]">
          {centsToBRLDisplay(balanceCents)}
        </p>
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setSoundEnabled(!soundEnabled)}
          className="flex h-9 w-9 items-center justify-center rounded-full border border-violet-400/30 bg-[#1a0a2e]/80 text-sm"
          aria-label={soundEnabled ? "Desativar som" : "Ativar som"}
        >
          {soundEnabled ? "🔊" : "🔇"}
        </button>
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