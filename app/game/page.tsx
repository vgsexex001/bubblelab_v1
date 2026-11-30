"use client";

import dynamic from "next/dynamic";
import { Suspense, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { GameHUD } from "@/components/game/GameHUD";
import { TutorialOverlay } from "@/components/tutorial/TutorialOverlay";
import { DepositModal } from "@/components/ui/DepositModal";
import { WithdrawModal } from "@/components/ui/WithdrawModal";
import { useGameStore } from "@/stores/gameStore";
import { useTutorialStore } from "@/stores/tutorialStore";
import { useUserContext } from "@/components/providers/UserProvider";

const GameEngineConnected = dynamic(
  () => import("@/components/GameEngine").then((m) => m.GameEngineConnected),
  {
    ssr: false,
    loading: () => (
      <div className="mx-auto flex h-[min(72vh,560px)] w-full max-w-lg items-center justify-center rounded-2xl border border-violet-500/20 bg-[#1a0a2e]/50 text-violet-200/60">
        Carregando jogo…
      </div>
    ),
  }
);

function GameScreenInner() {
  const searchParams = useSearchParams();
  const { profile } = useUserContext();
  const applyProfileStore = useGameStore((s) => s.applyProfile);
  const isDepositOpen = useGameStore((s) => s.isDepositOpen);
  const isWithdrawOpen = useGameStore((s) => s.isWithdrawOpen);
  const closeDeposit = useGameStore((s) => s.closeDeposit);
  const closeWithdraw = useGameStore((s) => s.closeWithdraw);
  const { active } = useTutorialStore();
  const isTutorialUrl = searchParams.get("tutorial") === "1";

  useEffect(() => {
    if (profile) applyProfileStore(profile);
  }, [profile, applyProfileStore]);

  const training = active || isTutorialUrl;

  return (
    <div className="relative min-h-dvh overflow-hidden pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-[env(safe-area-inset-top)]">
      <div
        className="pointer-events-none absolute inset-0 bg-cover bg-top opacity-95"
        style={{ backgroundImage: "url(/assets/backgrounds/background-main.webp)" }}
        aria-hidden
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#1a0a2e]/20 via-transparent to-[#0c0618]/70" aria-hidden />
      <GameHUD />
      {training && (
        <p className="relative z-[1] px-3 pt-1 text-center text-[11px] font-bold uppercase tracking-wide text-amber-200">
          Modo treino · valores simulados · sem movimentar saldo
        </p>
      )}
      <TutorialOverlay bootTraining={isTutorialUrl} />
      <main className="relative z-[1] mx-auto mt-1 flex w-full max-w-lg justify-center px-1.5">
        <GameEngineConnected trainingMode={training} />
      </main>
      <DepositModal open={isDepositOpen} onClose={closeDeposit} />
      <WithdrawModal open={isWithdrawOpen} onClose={closeWithdraw} />
    </div>
  );
}

export default function GameScreenPage() {
  return (
    <Suspense
      fallback={
        <div className="forest-bg flex min-h-screen items-center justify-center text-violet-200/70">
          Carregando…
        </div>
      }
    >
      <GameScreenInner />
    </Suspense>
  );
}