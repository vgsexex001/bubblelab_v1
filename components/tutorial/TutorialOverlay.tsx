"use client";

import Image from "next/image";
import { useTutorialStore, type TutorialStep } from "@/stores/tutorialStore";
import { TUTORIAL_COPY } from "@/lib/tutorial/script";
import { useTutorialVoice } from "@/hooks/useTutorialVoice";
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
  const [replayKey, setReplayKey] = useState(0);

  useEffect(() => {
    if (bootTraining && !active) {
      start();
    }
  }, [bootTraining, active, start]);

  useTutorialVoice(active ? step : null, active, replayKey);

  if (!active) return null;

  const copy = TUTORIAL_COPY[step];

  const repeatStep = () => {
    setReplayKey((k) => k + 1);
  };

  if (step === "welcome") {
    return (
      <AnimatePresence>
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          <motion.div
            className="glass-card glow-border max-w-sm rounded-3xl p-1"
            initial={{ scale: 0.92, y: 16 }}
            animate={{ scale: 1, y: 0 }}
          >
            <div className="rounded-[1.35rem] bg-gradient-to-b from-violet-900/90 to-[#1a0a2e] p-4">
              <Image
                src="/assets/ui/hero-play-banner.webp"
                alt=""
                width={400}
                height={120}
                className="mb-3 h-24 w-full rounded-2xl object-cover"
              />
              <h2 className="text-center text-lg font-bold text-white">{copy.title}</h2>
              <p className="mt-2 text-center text-sm leading-relaxed text-violet-100/85">{copy.body}</p>
              <p className="mt-2 text-center text-[10px] uppercase tracking-wide text-amber-200/80">
                Treino com pontuação simulada — sem movimentar saldo real
              </p>
              <div className="mt-5 space-y-2">
                <PrimaryCTA onClick={() => next()}>{copy.primary}</PrimaryCTA>
                <button
                  type="button"
                  onClick={skip}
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
  const spotlight = spotlightForStep(step);

  return (
    <>
      <div className="pointer-events-none fixed inset-0 z-40 bg-black/55 backdrop-blur-[2px]" aria-hidden />
      {spotlight && (
        <div
          className="pointer-events-none fixed z-40 rounded-full border-2 border-magic-gold/90 bg-magic-gold/10 shadow-[0_0_24px_rgba(245,213,71,0.45)]"
          style={spotlight}
        />
      )}

      <motion.div
        key={step}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="pointer-events-none fixed inset-x-0 top-28 z-50 mx-auto max-w-sm px-6 text-center"
      >
        <p className="text-base font-semibold leading-relaxed text-white drop-shadow-[0_2px_12px_rgba(0,0,0,0.8)]">
          {copy.body}
        </p>
        <p className="mt-2 text-[10px] text-violet-200/70">Modo treino · valores simulados</p>
      </motion.div>

      <motion.div
        className="pointer-events-none fixed bottom-32 right-[22%] z-50"
        animate={{ y: [0, -10, 0] }}
        transition={{ repeat: Infinity, duration: 1.2 }}
      >
        {step === "aim" && (
          <Image src="/assets/ui/hand-pointer.svg" alt="" width={56} height={56} className="drop-shadow-lg" />
        )}
      </motion.div>

      <article className="fixed bottom-6 left-0 right-0 z-50 flex flex-col items-center gap-2 px-4">
        {tapToContinue && (
          <button
            type="button"
            onClick={() => {
              if (step === "done") {
                onStartGame?.();
                skip();
              } else {
                next();
              }
            }}
            className="rounded-full bg-[#1a0a2e]/90 px-6 py-2.5 text-sm font-semibold text-magic-gold ring-1 ring-violet-400/40"
          >
            {step === "done" ? copy.primary ?? "JOGAR" : "Toque para continuar"}
          </button>
        )}
        {step === "aim" && (
          <button
            type="button"
            onClick={next}
            className="text-xs text-violet-100 underline"
          >
            Entendi, continuar
          </button>
        )}
        <div className="flex gap-3">
          <button
            type="button"
            onClick={repeatStep}
            className="rounded-full border border-white/25 px-4 py-1.5 text-xs text-white/90"
          >
            Repetir instrução
          </button>
          <button type="button" onClick={skip} className="rounded-full px-4 py-1.5 text-xs text-violet-200/80">
            Pular tutorial
          </button>
        </div>
      </article>
    </>
  );
}

function spotlightForStep(step: TutorialStep): CSSProperties | null {
  switch (step) {
    case "progress":
      return { top: 72, left: "18%", width: "64%", height: 56 };
    case "bomb":
      return { top: 150, right: "20%", width: 56, height: 56 };
    case "stone":
      return { top: 150, right: "12%", width: 56, height: 56 };
    default:
      return null;
  }
}