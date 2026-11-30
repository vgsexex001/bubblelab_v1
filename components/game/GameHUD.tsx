"use client";

import { centsToBRLDisplay } from "@/lib/utils/paymentUtils";
import { useGameStore } from "@/stores/gameStore";
import { useUiStore } from "@/stores/uiStore";
import { useTutorialStore } from "@/stores/tutorialStore";

export function GameHUD() {
  const balanceCents = useGameStore((s) => s.balanceCents);
  const levelProgressPercent = useGameStore((s) => s.levelProgressPercent);
  const entryStakeCents = useUiStore((s) => s.entryStakeCents);
  const skip = useTutorialStore((s) => s.skip);
  const tutorialActive = useTutorialStore((s) => s.active);

  const sessionDisplay = tutorialActive
    ? centsToBRLDisplay(Math.round((levelProgressPercent / 100) * entryStakeCents * 2))
    : centsToBRLDisplay(balanceCents);

  return (
    <div className="mx-auto w-full max-w-lg px-3 pt-2">
      <div className="glass-card flex items-center justify-between gap-2 rounded-full px-3 py-2">
        <div className="min-w-[72px] text-left">
          <p className="text-[10px] text-violet-200/50">Entrada</p>
          <p className="text-sm font-bold text-magic-gold">{centsToBRLDisplay(entryStakeCents)}</p>
        </div>
        <div className="flex-1 text-center" data-tutorial-anchor="progress">
          <p className="text-xl font-black text-magic-money drop-shadow-[0_0_10px_rgba(74,222,128,0.4)]">
            {sessionDisplay}
          </p>
          {tutorialActive && (
            <p className="text-[9px] uppercase tracking-wide text-amber-200/80">Valor simulado</p>
          )}
          <div className="mx-auto mt-1 h-1.5 w-full max-w-[140px] overflow-hidden rounded-full bg-black/40">
            <div
              className="h-full rounded-full bg-gradient-to-r from-violet-400 to-emerald-400 transition-all duration-500"
              style={{ width: `${Math.min(100, levelProgressPercent)}%` }}
            />
          </div>
        </div>
        <button
          type="button"
          onClick={skip}
          className="shrink-0 rounded-full border border-white/25 px-2.5 py-1 text-[10px] font-medium text-white/90"
        >
          Pular tutorial
        </button>
      </div>
    </div>
  );
}