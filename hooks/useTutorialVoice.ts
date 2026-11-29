"use client";

import { useCallback, useEffect } from "react";
import type { TutorialStep } from "@/stores/tutorialStore";
import { useUiStore } from "@/stores/uiStore";
import { playTutorialNarration, stopTutorialNarration } from "@/lib/audio/tutorialNarration";

export function useTutorialVoice(step: TutorialStep | null, enabled: boolean, replayKey = 0) {
  const narrationEnabled = useUiStore((s) => s.narrationEnabled);
  const narrationVolume = useUiStore((s) => s.narrationVolume);

  const cancel = useCallback(() => {
    stopTutorialNarration();
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
  }, []);

  useEffect(() => {
    if (!enabled || !step || !narrationEnabled) {
      cancel();
      return;
    }

    void playTutorialNarration(step, narrationVolume);

    return () => cancel();
  }, [step, enabled, narrationEnabled, narrationVolume, replayKey, cancel]);

  return { cancel };
}