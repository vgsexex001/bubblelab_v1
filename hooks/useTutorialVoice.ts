"use client";

import { useCallback, useEffect, useRef } from "react";
import type { TutorialStep } from "@/stores/tutorialStore";
import { TUTORIAL_VOICES } from "@/lib/tutorial/script";
import { useUiStore } from "@/stores/uiStore";

export function useTutorialVoice(step: TutorialStep | null, enabled: boolean) {
  const narrationEnabled = useUiStore((s) => s.narrationEnabled);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  const cancel = useCallback(() => {
    if (typeof window === "undefined" || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    utteranceRef.current = null;
  }, []);

  useEffect(() => {
    if (!enabled || !step || !narrationEnabled) {
      cancel();
      return;
    }

    if (typeof window === "undefined" || !window.speechSynthesis) return;

    const text = TUTORIAL_VOICES[step];
    if (!text) return;

    cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "pt-BR";
    utterance.rate = 1;

    const pickVoice = () => {
      const voices = window.speechSynthesis.getVoices();
      const pt = voices.find((v) => v.lang.toLowerCase().startsWith("pt"));
      if (pt) utterance.voice = pt;
    };

    pickVoice();
    window.speechSynthesis.onvoiceschanged = pickVoice;
    utteranceRef.current = utterance;
    window.speechSynthesis.speak(utterance);

    return () => {
      window.speechSynthesis.onvoiceschanged = null;
      cancel();
    };
  }, [step, enabled, narrationEnabled, cancel]);

  return { cancel };
}