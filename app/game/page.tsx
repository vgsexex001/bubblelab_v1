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
  const { start, completed, active } = useTutorialStore();

  useEffect(() => {
    if (profile) applyProfileStore(profile);
  }, [profile, applyProfileStore]);

  useEffect(() => {
    const tutorial = searchParams.get("tutorial");
    if (tutorial === "1" && !completed) {
      start();
    }
  }, [searchParams, start, completed]);

  const training = active || searchParams.get("tutorial") === "1";

  return (
    <div className="forest-bg relative min-h-screen pb-6">
      <GameHUD />
      <main className="relative mx-auto mt-2 flex w-full max-w-lg justify-center px-2">
        <GameEngineConnected trainingMode={training} />
      </main>
      <TutorialOverlay />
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