"use client";

import Image from "next/image";
import { useTutorialStore, type TutorialStep } from "@/stores/tutorialStore";
import { TUTORIAL_COPY } from "@/lib/tutorial/script";
import { useTutorialVoice } from "@/hooks/useTutorialVoice";
import { ensureNarration, replayNarration, unlockNarration } from "@/lib/audio/tutorialNarration";
import { useUiStore } from "@/stores/uiStore";
import { PrimaryCTA } from "@/components/ui/magic/PrimaryCTA";
import { motion, AnimatePresence } from "framer-motion";
import { useEffect, useState, type CSSProperties } from "react";

export function TutorialOverlay({
  onStartGame,
  bootTraining = false,
}: {
  onStartGame?: () => void;
  bootTraining?: boolean;
}) {
  const { active, step, next, skip, start } = useTutorialStore();
  const narrationVolume = useUiStore((s) => s.narrationVolume);
  const spotlight = useTutorialSpotlight(active ? step : "welcome");
  const shooter = useShooterHand(active && step !== "welcome");

  useEffect(() => {
    if (bootTraining && !active) {
      start();
    }
  }, [bootTraining, active, start]);

  useTutorialVoice(active ? step : null, active);

  if (!active) return null;

  const copy = TUTORIAL_COPY[step];

  const repeatStep = () => {
    replayNarration(step);
  };

  const beginStep = (action: () => void) => {
    unlockNarration();
    action();
  };

  if (step === "welcome") {
    return (
      <AnimatePresence>
        <motion.div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:items-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          <motion.div
            className="glass-card glow-border max-w-sm rounded-3xl p-1"
            initial={{ scale: 0.92, y: 16 }}
            animate={{ scale: 1, y: 0 }}
            onPointerDown={(event) => {
              const target = event.target as HTMLElement;
              if (target.closest("button")) return;
              ensureNarration(step, narrationVolume);
            }}
          >
            <div className="rounded-[1.35rem] bg-gradient-to-b from-violet-900/90 to-[#1a0a2e] p-4">
              <Image
                src="/assets/ui/tutorial-banner.webp"
                alt=""
                width={1448}
                height={1086}
                unoptimized
                className="mb-3 h-40 w-full rounded-2xl object-cover object-[center_30%]"
              />
              <h2 className="text-center text-lg font-bold text-white">{copy.title}</h2>
              <p className="mt-2 text-center text-sm leading-relaxed text-violet-100/85">{copy.body}</p>
              <p className="mt-2 text-center text-[10px] uppercase tracking-wide text-amber-200/80">
                Treino com pontuação simulada — sem movimentar saldo real
              </p>
              <div className="mt-5 space-y-2">
                <PrimaryCTA onClick={() => beginStep(() => next())}>{copy.primary}</PrimaryCTA>
                <button
                  type="button"
                  onClick={() => beginStep(skip)}
                  className="w-full rounded-full border border-white/20 py-3 text-sm font-semibold text-white/90"
                >
                  {copy.secondary}
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      </AnimatePresence>
    );
  }

  const tapToContinue = step !== "aim";

  return (
    <>
      {spotlight && (
        <div
          className="pointer-events-none fixed z-40 rounded-2xl border-2 border-magic-gold/90"
          style={{ ...spotlight, boxShadow: "0 0 0 9999px rgba(8,4,18,0.28)" }}
        />
      )}

      {step === "aim" && shooter && (
        <motion.div
          className="pointer-events-none fixed z-50"
          style={{ left: shooter.left - 54, top: shooter.top - 4 }}
          animate={{ x: [10, -4, 10], y: [10, -52, 10] }}
          transition={{ repeat: Infinity, duration: 1.6, ease: "easeInOut" }}
        >
          <Image
            src="/assets/ui/hand-pointer.svg"
            alt=""
            width={56}
            height={56}
            className="drop-shadow-[0_2px_6px_rgba(0,0,0,0.65)]"
          />
        </motion.div>
      )}

      <article
        data-tutorial-card
        className="relative z-50 mx-3 mb-1 mt-1 flex flex-col items-center gap-1.5"
      >
        <p className="max-w-sm rounded-2xl bg-[#12081f]/92 px-3 py-1.5 text-center text-[13px] font-semibold leading-snug text-white ring-1 ring-white/15">
          {copy.body}
        </p>
        {tapToContinue && (
          <button
            type="button"
            onClick={() => {
              beginStep(() => {
                if (step === "done") {
                  onStartGame?.();
                  skip();
                } else {
                  next();
                }
              });
            }}
            className="rounded-full bg-[#1a0a2e]/90 px-6 py-2.5 text-sm font-semibold text-magic-gold ring-1 ring-violet-400/40"
          >
            {step === "done" ? copy.primary ?? "JOGAR" : "Toque para continuar"}
          </button>
        )}
        {step === "aim" && (
          <button
            type="button"
            onClick={() => beginStep(next)}
            className="text-xs text-violet-100 underline"
          >
            Entendi, continuar
          </button>
        )}
        <button
          type="button"
          onClick={repeatStep}
          className="rounded-full border border-white/40 bg-[#1a0a2e]/80 px-4 py-1.5 text-xs font-semibold text-white"
        >
          Repetir instrução
        </button>
      </article>
    </>
  );
}

function useShooterHand(enabled: boolean): { left: number; top: number } | null {
  const [hand, setHand] = useState<{ left: number; top: number } | null>(null);

  useEffect(() => {
    if (!enabled) {
      setHand(null);
      return;
    }
    const onAnchors = (event: Event) => {
      const shooter = (event as CustomEvent).detail?.shooter as { left: number; top: number } | null;
      if (shooter) setHand(shooter);
    };
    window.addEventListener("bubblelab:anchors", onAnchors);
    return () => window.removeEventListener("bubblelab:anchors", onAnchors);
  }, [enabled]);

  return hand;
}

function useTutorialSpotlight(step: TutorialStep): CSSProperties | null {
  const [box, setBox] = useState<CSSProperties | null>(null);

  useEffect(() => {
    let anchors: {
      bomb?: { left: number; top: number } | null;
      stone?: { left: number; top: number } | null;
      shooter?: { left: number; top: number } | null;
    } = {};

    const place = () => {
      if (step === "welcome" || step === "done") {
        setBox(null);
        return;
      }
      if (step === "progress") {
        const el = document.querySelector("[data-tutorial-anchor='progress']");
        if (!el) return;
        const r = el.getBoundingClientRect();
        setBox({ top: r.top - 6, left: r.left - 8, width: r.width + 16, height: r.height + 12 });
        return;
      }
      if (step === "aim" && anchors.shooter) {
        setBox({
          top: anchors.shooter.top - 36,
          left: anchors.shooter.left - 48,
          width: 96,
          height: 96,
          borderRadius: 999,
        });
        return;
      }
      const point = step === "bomb" ? anchors.bomb : step === "stone" ? anchors.stone : null;
      if (!point) return;
      setBox({ top: point.top - 28, left: point.left - 28, width: 56, height: 56, borderRadius: 999 });
    };

    const onAnchors = (event: Event) => {
      anchors = (event as CustomEvent).detail ?? {};
      place();
    };

    place();
    window.addEventListener("bubblelab:anchors", onAnchors);
    window.addEventListener("resize", place);
    const timer = window.setInterval(place, 500);
    return () => {
      window.removeEventListener("bubblelab:anchors", onAnchors);
      window.removeEventListener("resize", place);
      window.clearInterval(timer);
    };
  }, [step]);

  return box;
}