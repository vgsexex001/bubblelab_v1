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
  const tutorialStep = useTutorialStore((s) => s.step);
  const simulatedPoints = Math.round(levelProgressPercent);

  return (
    <div className="mx-auto w-full max-w-lg px-3 pt-2">
      <div className="glass-card flex items-center justify-between gap-2 rounded-full px-3 py-2">
        <div className="min-w-[72px] text-left">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-violet-100/70">
            {tutorialActive ? "Modo" : "Entrada"}
          </p>
          <p className="text-sm font-bold text-magic-gold">
            {tutorialActive ? "Treino" : centsToBRLDisplay(entryStakeCents)}
          </p>
        </div>
        <div className="flex-1 text-center" data-tutorial-anchor="progress">
          <p className="text-xl font-black text-amber-50">
            {tutorialActive ? `${simulatedPoints} pts` : centsToBRLDisplay(balanceCents)}
          </p>
          {tutorialActive && (
            <p className="text-[9px] font-bold uppercase tracking-wide text-amber-200">Pontos simulados</p>
          )}
          <div
            className="mx-auto mt-1 h-1.5 w-full max-w-[140px] overflow-hidden rounded-full bg-black/55 ring-1 ring-white/20"
            aria-hidden
          >
            <div
              className="h-full rounded-full bg-gradient-to-r from-violet-300 to-emerald-300 transition-all duration-500"
              style={{ width: `${Math.min(100, levelProgressPercent)}%` }}
            />
          </div>
        </div>
        {tutorialActive && tutorialStep !== "welcome" ? (
          <button
            type="button"
            onClick={skip}
            className="shrink-0 rounded-full border border-white/40 bg-[#1a0a2e]/80 px-2.5 py-1 text-[10px] font-semibold text-white"
          >
            Pular tutorial
          </button>
        ) : tutorialActive ? (
          <span className="w-16 shrink-0" aria-hidden />
        ) : null}
      </div>
    </div>
  );
}