"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type Phaser from "phaser";
import { bootBubbleLabGame } from "@/lib/engine/GameScene";
import type { SfxKind, TargetOutcome } from "@/lib/engine/types";
import { playSfx, resumeAudioContext, suspendAudioContext } from "@/lib/audio/soundManager";
import { pauseTutorialNarration, resumeTutorialNarration } from "@/lib/audio/tutorialNarration";
import { useUiStore } from "@/stores/uiStore";
import { useGameStore } from "@/stores/gameStore";
import { useTutorialStore } from "@/stores/tutorialStore";
import { resolveRound, startRound } from "@/lib/api/roundClient";
import { canvasSizeForArena } from "@/lib/engine/arenaLayout.mjs";
import { renderScale, worldSize } from "@/lib/engine/pointerWorld.mjs";

interface GameEngineProps {
  width?: number;
  height?: number;
  cssWidth?: number;
  cssHeight?: number;
  targetOutcome: TargetOutcome;
  multiplier: number;
  trainingMode?: boolean;
  roundKey?: string;
  onNearMiss: () => void;
  onOutcome: (outcome: TargetOutcome, score: number) => void;
  onShotFired: () => void;
  onTrainingScore?: (points: number) => void;
}

function pinCanvas(game: Phaser.Game, cssWidth: number, cssHeight: number) {
  const canvas = game.canvas;
  canvas.style.width = `${cssWidth}px`;
  canvas.style.height = `${cssHeight}px`;
  canvas.style.touchAction = "none";
  game.scale.refresh();
}

export function GameEngine({
  width = 360,
  height = 520,
  cssWidth = width,
  cssHeight = height,
  targetOutcome,
  multiplier,
  trainingMode,
  roundKey = "boot",
  onNearMiss,
  onOutcome,
  onShotFired,
  onTrainingScore,
}: GameEngineProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const gameRef = useRef<Phaser.Game | null>(null);
  const bootKey = useRef<string | null>(null);
  const sfxEnabled = useUiStore((s) => s.sfxEnabled);
  const callbacksRef = useRef({ onNearMiss, onOutcome, onShotFired, onTrainingScore, sfxEnabled });

  useEffect(() => {
    callbacksRef.current = { onNearMiss, onOutcome, onShotFired, onTrainingScore, sfxEnabled };
  }, [onNearMiss, onOutcome, onShotFired, onTrainingScore, sfxEnabled]);

  const onPlaySound = useCallback((kind: SfxKind) => {
    if (!callbacksRef.current.sfxEnabled) return;
    resumeAudioContext();
    playSfx(kind);
  }, []);

  useEffect(() => {
    if (!containerRef.current || gameRef.current) return;
    const sceneKey = `${width}x${height}:${targetOutcome}:${multiplier}:${trainingMode ? 1 : 0}:${roundKey}`;

    const game = bootBubbleLabGame(
      containerRef.current,
      {
        width,
        height,
        targetOutcome,
        multiplier,
        trainingMode,
      },
      {
        onNearMiss: () => callbacksRef.current.onNearMiss(),
        onOutcome: (o, s) => callbacksRef.current.onOutcome(o, s),
        onShotFired: () => {
          onPlaySound("shoot");
          callbacksRef.current.onShotFired();
        },
        onPlaySound,
        onTrainingScore: (points: number) => callbacksRef.current.onTrainingScore?.(points),
      }
    );
    pinCanvas(game, cssWidth, cssHeight);
    gameRef.current = game;
    bootKey.current = sceneKey;

    return () => {
      gameRef.current?.destroy(true);
      gameRef.current = null;
      bootKey.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const onVisibility = () => {
      const game = gameRef.current;
      if (document.hidden) {
        game?.loop.sleep();
        suspendAudioContext();
        pauseTutorialNarration();
        return;
      }
      game?.loop.wake();
      resumeAudioContext();
      resumeTutorialNarration();
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  useEffect(() => {
    const game = gameRef.current;
    if (!game) return;
    const sceneKey = `${width}x${height}:${targetOutcome}:${multiplier}:${trainingMode ? 1 : 0}:${roundKey}`;
    game.scale.resize(width, height);
    pinCanvas(game, cssWidth, cssHeight);
    if (bootKey.current === sceneKey) return;
    bootKey.current = sceneKey;
    game.scene.start("GameScene", {
      config: { width, height, targetOutcome, multiplier, trainingMode },
      callbacks: {
        onNearMiss: () => callbacksRef.current.onNearMiss(),
        onOutcome: (o: TargetOutcome, s: number) => callbacksRef.current.onOutcome(o, s),
        onShotFired: () => {
          onPlaySound("shoot");
          callbacksRef.current.onShotFired();
        },
        onPlaySound,
        onTrainingScore: (points: number) => callbacksRef.current.onTrainingScore?.(points),
      },
    });
  }, [targetOutcome, multiplier, width, height, cssWidth, cssHeight, trainingMode, roundKey, onPlaySound]);

  return (
    <div
      ref={containerRef}
      data-tutorial-anchor="arena"
      className="touch-none overflow-hidden rounded-2xl border border-violet-400/25 shadow-magic"
      style={{ width: cssWidth, height: cssHeight, touchAction: "none" }}
    />
  );
}

export function GameEngineConnected({ trainingMode = false }: { trainingMode?: boolean }) {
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
  const setLevelProgress = useGameStore((s) => s.setLevelProgress);

  const tutorialStep = useTutorialStore((s) => s.step);
  const tutorialNext = useTutorialStore((s) => s.next);
  const tutorialActive = useTutorialStore((s) => s.active);

  const [size, setSize] = useState(() => {
    const css = canvasSizeForArena(360, 640);
    return { cssW: css.w, cssH: css.h, scale: 1 };
  });

  useEffect(() => {
    const update = () => {
      const viewport = window.visualViewport;
      const viewportW = viewport?.width ?? window.innerWidth;
      const viewportH = viewport?.height ?? window.innerHeight;
      const safeBottom = Number.parseFloat(
        getComputedStyle(document.documentElement).getPropertyValue("--safe-bottom")
      );
      const dock = tutorialActive && tutorialStep !== "welcome" ? 100 : 0;
      const chrome = 160 + dock + (Number.isFinite(safeBottom) ? safeBottom : 0);
      const maxW = Math.min(440, Math.max(280, Math.floor(viewportW - 8)));
      const maxH = Math.max(340, Math.floor(viewportH - chrome));
      const next = canvasSizeForArena(maxW, maxH);
      const scale = renderScale(next.w, window.devicePixelRatio || 1);
      setSize((current) =>
        current.cssW === next.w && current.cssH === next.h && current.scale === scale
          ? current
          : { cssW: next.w, cssH: next.h, scale }
      );
    };
    update();
    window.addEventListener("resize", update);
    window.addEventListener("orientationchange", update);
    window.visualViewport?.addEventListener("resize", update);
    window.visualViewport?.addEventListener("scroll", update);
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("orientationchange", update);
      window.visualViewport?.removeEventListener("resize", update);
      window.visualViewport?.removeEventListener("scroll", update);
    };
  }, [tutorialActive, tutorialStep]);

  const resolvingRef = useRef(false);

  const loadRound = useCallback(async () => {
    if (trainingMode) return;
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
  }, [setBalance, setGameId, setRoundLoading, setTargetOutcome, trainingMode]);

  useEffect(() => {
    if (trainingMode) {
      setRoundLoading(false);
      setGameId("training");
      setTargetOutcome("win");
      setLevelProgress(0);
      return;
    }
    loadRound();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trainingMode]);

  const handleNearMiss = useCallback(() => {
    useGameStore.setState({ nearMissActive: true });
  }, []);

  const handleShotFired = useCallback(() => {
    if (tutorialActive && tutorialStep === "aim") {
      tutorialNext();
    }
  }, [tutorialActive, tutorialStep, tutorialNext]);

  const handleTrainingScore = useCallback(
    (points: number) => {
      if (!trainingMode || points <= 0) return;
      setLevelProgress(Math.min(100, useGameStore.getState().levelProgressPercent + points));
    },
    [trainingMode, setLevelProgress]
  );

  const handleOutcome = useCallback(
    async (outcome: TargetOutcome, score: number) => {
      void score;
      if (trainingMode) return;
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
    [gameId, bumpHeat, crashHeat, setBalance, loadRound, trainingMode]
  );

  if (roundLoading && !gameId && !trainingMode) {
    return (
      <div
        className="flex w-full items-center justify-center rounded-2xl border border-violet-500/20 bg-[#1a0a2e]/50 text-violet-200/60"
        style={{ height: size.cssH, width: size.cssW }}
      >
        Preparando rodada…
      </div>
    );
  }

  return (
    <GameEngine
      width={worldSize(size.cssW, size.cssH, size.scale).w}
      height={worldSize(size.cssW, size.cssH, size.scale).h}
      cssWidth={size.cssW}
      cssHeight={size.cssH}
      trainingMode={trainingMode}
      roundKey={trainingMode ? "training" : gameId ?? "boot"}
      targetOutcome={trainingMode ? "win" : targetOutcome}
      multiplier={multiplier}
      onNearMiss={handleNearMiss}
      onOutcome={handleOutcome}
      onShotFired={handleShotFired}
      onTrainingScore={handleTrainingScore}
    />
  );
}