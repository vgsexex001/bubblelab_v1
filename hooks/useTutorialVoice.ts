"use client";

import { useEffect } from "react";
import type { TutorialStep } from "@/stores/tutorialStore";
import { useTutorialStore } from "@/stores/tutorialStore";
import { useUiStore } from "@/stores/uiStore";
import {
  playTutorialNarration,
  setNarrationVolume,
  stopTutorialNarration,
} from "@/lib/audio/tutorialNarration";

export function useTutorialVoice(step: TutorialStep | null, enabled: boolean) {
  const narrationEnabled = useUiStore((s) => s.narrationEnabled);
  const narrationVolume = useUiStore((s) => s.narrationVolume);

  useEffect(() => {
    setNarrationVolume(narrationVolume);
  }, [narrationVolume]);

  useEffect(() => {
    if (!enabled || !step || !narrationEnabled) stopTutorialNarration();
  }, [enabled, step, narrationEnabled]);

  useEffect(() => {
    if (!enabled || !narrationEnabled) return;
    return useTutorialStore.subscribe((state, previous) => {
      if (!state.active || state.step === previous.step) return;
      playTutorialNarration(state.step, useUiStore.getState().narrationVolume);
    });
  }, [enabled, narrationEnabled]);

  useEffect(() => () => stopTutorialNarration(), []);
}