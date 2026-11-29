"use client";

import { useTutorialStore, type TutorialStep } from "@/stores/tutorialStore";
import { TUTORIAL_COPY } from "@/lib/tutorial/script";
import { useTutorialVoice } from "@/hooks/useTutorialVoice";
import { PrimaryCTA } from "@/components/ui/magic/PrimaryCTA";
import { motion, AnimatePresence } from "framer-motion";

export function TutorialOverlay({ onStartGame }: { onStartGame?: () => void }) {
  const { active, step, next, skip } = useTutorialStore();
  useTutorialVoice(active ? step : null, active);

  if (!active) return null;

  const copy = TUTORIAL_COPY[step];

  if (step === "welcome") {
    return (
      <AnimatePresence>
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          <motion.div
            className="glass-card glow-border max-w-sm rounded-3xl p-1"
            initial={{ scale: 0.92, y: 16 }}
            animate={{ scale: 1, y: 0 }}
          >
            <div className="rounded-[1.35rem] bg-gradient-to-b from-violet-900/80 to-[#1a0a2e] p-4">
              <div className="mb-3 rounded-2xl bg-gradient-to-r from-amber-400/90 via-yellow-300 to-amber-500 py-2 text-center text-sm font-black uppercase tracking-wide text-purple-950 shadow-lg">
                Rodada grátis
              </div>
              <h2 className="text-center text-lg font-bold text-white">{copy.title}</h2>
              <p className="mt-2 text-center text-sm leading-relaxed text-violet-100/85">{copy.body}</p>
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

  return (
    <div
      className="pointer-events-none fixed inset-0 z-40 flex flex-col items-center justify-center px-6"
      role="presentation"
    >
      <motion.p
        key={step}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="pointer-events-auto max-w-sm text-center text-base font-semibold leading-relaxed text-white drop-shadow-lg"
      >
        {copy.body}
      </motion.p>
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
          className="pointer-events-auto mt-4 text-sm font-semibold text-magic-gold"
        >
          {step === "done" ? copy.primary ?? "JOGAR" : "Toque para continuar"}
        </button>
      )}
      {step === "aim" && (
        <button
          type="button"
          onClick={next}
          className="pointer-events-auto mt-6 text-xs text-violet-200/70 underline"
        >
          Entendi, continuar
        </button>
      )}
      <HighlightHint step={step} />
    </div>
  );
}

function HighlightHint({ step }: { step: TutorialStep }) {
  if (step === "progress") {
    return (
      <span className="pointer-events-none absolute top-24 text-2xl" aria-hidden>
        ⬆️
      </span>
    );
  }
  if (step === "bomb" || step === "stone") {
    return (
      <span className="pointer-events-none absolute top-36 right-8 h-16 w-16 animate-pulse rounded-full border-2 border-magic-gold/80 bg-magic-gold/10" />
    );
  }
  if (step === "aim") {
    return (
      <span className="pointer-events-none absolute bottom-28 text-3xl animate-bounce">👆</span>
    );
  }
  return null;
}