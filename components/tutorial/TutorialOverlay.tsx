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
  const spotlight = useTutorialSpotlight(active ? step : "welcome");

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
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:items-center"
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
                src="/assets/ui/welcome-banner.svg"
                alt=""
                width={800}
                height={280}
                unoptimized
                className="mb-3 h-28 w-full rounded-2xl object-cover"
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

  return (
    <>
      {spotlight && (
        <div
          className="pointer-events-none fixed z-40 rounded-2xl border-2 border-magic-gold/90"
          style={{ ...spotlight, boxShadow: "0 0 0 9999px rgba(8,4,18,0.72)" }}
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

      <article className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-0 right-0 z-50 flex flex-col items-center gap-2 px-4">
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

function useTutorialSpotlight(step: TutorialStep): CSSProperties | null {
  const [box, setBox] = useState<CSSProperties | null>(null);

  useEffect(() => {
    let anchors: { bomb?: { left: number; top: number } | null; stone?: { left: number; top: number } | null } =
      {};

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
      if (step === "aim") {
        const el = document.querySelector("[data-tutorial-anchor='arena']");
        if (!el) return;
        const r = el.getBoundingClientRect();
        setBox({ top: r.bottom - 128, left: r.left + r.width / 2 - 72, width: 144, height: 112 });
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