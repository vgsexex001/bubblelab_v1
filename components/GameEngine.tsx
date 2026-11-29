"use client";

import { useCallback, useEffect, useRef } from "react";
import type Phaser from "phaser";
import { bootBubbleLabGame } from "@/lib/engine/GameScene";
import type { TargetOutcome } from "@/lib/engine/types";
import { useGameStore } from "@/stores/gameStore";
import { resolveRound, startRound } from "@/lib/api/roundClient";

interface GameEngineProps {
  width?: number;
  height?: number;
  targetOutcome: TargetOutcome;
  multiplier: number;
  onNearMiss: () => void;
  onOutcome: (outcome: TargetOutcome, score: number) => void;
}

export function GameEngine({
  width = 640,
  height = 520,
  targetOutcome,
  multiplier,
  onNearMiss,
  onOutcome,
}: GameEngineProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const gameRef = useRef<Phaser.Game | null>(null);

  useEffect(() => {
    if (!containerRef.current || gameRef.current) return;

    gameRef.current = bootBubbleLabGame(
      containerRef.current,
      {
        width,
        height,
        targetOutcome,
        multiplier,
      },
      {
        onNearMiss,
        onOutcome,
        onShotFired: () => {},
      }
    );

    return () => {
      gameRef.current?.destroy(true);
      gameRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const game = gameRef.current;
    if (!game) return;
    game.scene.start("GameScene", {
      config: { width, height, targetOutcome, multiplier },
      callbacks: { onNearMiss, onOutcome, onShotFired: () => {} },
    });
  }, [targetOutcome, multiplier, width, height, onNearMiss, onOutcome]);

  return (
    <div
      ref={containerRef}
      className="w-full overflow-hidden rounded-xl border border-purple-500/30 shadow-[0_0_40px_rgba(168,85,247,0.15)]"
      style={{ maxWidth: width }}
    />
  );
}

export function GameEngineConnected() {
  const targetOutcome = useGameStore((s) => s.targetOutcome);
  const multiplier = useGameStore((s) => s.multiplier);
  const gameId = useGameStore((s) => s.gameId);
  const roundLoading = useGameStore((s) => s.roundLoading);
  const bumpHeat = useGameStore((s) => s.bumpHeat);
  const crashHeat = useGameStore((s) => s.crashHeat);
  const setBalance = useGameStore((s) => s.setBalance);
  const setTargetOutcome = useGameStore((s) => s.setTargetOutcome);
  const setGameId = useGameStore((s) => s.setGameId);
  const setRoundLoading = useGameStore((s) => s.setRoundLoading);

  const resolvingRef = useRef(false);

  const loadRound = useCallback(async () => {
    setRoundLoading(true);
    try {
      const mult = useGameStore.getState().multiplier;
      const data = await startRound(mult);
      setGameId(data.gameId);
      setTargetOutcome(data.targetOutcome);
      if (typeof data.balanceCents === "number") {
        setBalance(data.balanceCents);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setRoundLoading(false);
    }
  }, [setBalance, setGameId, setRoundLoading, setTargetOutcome]);

  useEffect(() => {
    loadRound();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleNearMiss = useCallback(() => {
    useGameStore.setState({ nearMissActive: true });
  }, []);

  const handleOutcome = useCallback(
    async (outcome: TargetOutcome, score: number) => {
      void score;
      if (!gameId || resolvingRef.current) return;
      resolvingRef.current = true;

      try {
        const result = await resolveRound(gameId, outcome);

        if (result.outcome === "win" || result.outcome === "jackpot") {
          bumpHeat();
        } else if (result.outcome === "loss") {
          crashHeat();
        }

        if (typeof result.balanceCents === "number") {
          setBalance(result.balanceCents);
        } else if (result.payoutCents > 0) {
          useGameStore.setState((s) => ({
            balanceCents: s.balanceCents + result.payoutCents,
            sessionScore: s.sessionScore + result.payoutCents,
          }));
        }

      } catch (e) {
        console.error(e);
      } finally {
        resolvingRef.current = false;
        await loadRound();
      }
    },
    [gameId, bumpHeat, crashHeat, setBalance, loadRound]
  );

  if (roundLoading && !gameId) {
    return (
      <div className="flex h-[520px] w-full max-w-[640px] items-center justify-center rounded-xl border border-zinc-700 bg-zinc-900/50 text-zinc-400">
        Preparando rodada...
      </div>
    );
  }

  return (
    <GameEngine
      targetOutcome={targetOutcome}
      multiplier={multiplier}
      onNearMiss={handleNearMiss}
      onOutcome={handleOutcome}
    />
  );
}