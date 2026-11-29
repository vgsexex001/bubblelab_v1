"use client";

import { useEffect, useRef } from "react";
import type Phaser from "phaser";
import { bootBubbleLabGame } from "@/lib/engine/GameScene";
import type { TargetOutcome } from "@/lib/engine/types";
import { useGameStore } from "@/stores/gameStore";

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

    gameRef.current = bootBubbleLabGame(containerRef.current, {
      width,
      height,
      targetOutcome,
      multiplier,
    }, {
      onNearMiss,
      onOutcome,
      onShotFired: () => {},
    });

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
  const bumpHeat = useGameStore((s) => s.bumpHeat);
  const crashHeat = useGameStore((s) => s.crashHeat);
  const setBalance = useGameStore((s) => s.setBalance);
  const balanceCents = useGameStore((s) => s.balanceCents);

  const handleOutcome = (outcome: TargetOutcome, score: number) => {
    if (outcome === "win" || outcome === "jackpot") {
      bumpHeat();
      setBalance(balanceCents + score);
    } else if (outcome === "loss") {
      crashHeat();
    }
  };

  return (
    <GameEngine
      targetOutcome={targetOutcome}
      multiplier={multiplier}
      onNearMiss={() => useGameStore.setState({ nearMissActive: true })}
      onOutcome={handleOutcome}
    />
  );
}