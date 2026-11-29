"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

export type TutorialStep =
  | "welcome"
  | "aim"
  | "progress"
  | "bomb"
  | "stone"
  | "done";

interface TutorialStore {
  active: boolean;
  step: TutorialStep;
  completed: boolean;
  start: () => void;
  skip: () => void;
  next: () => void;
  goTo: (step: TutorialStep) => void;
  resetForTraining: () => void;
}

const ORDER: TutorialStep[] = ["welcome", "aim", "progress", "bomb", "stone", "done"];

function nextStep(current: TutorialStep): TutorialStep {
  const i = ORDER.indexOf(current);
  if (i < 0 || i >= ORDER.length - 1) return "done";
  return ORDER[i + 1];
}

export const useTutorialStore = create<TutorialStore>()(
  persist(
    (set, get) => ({
      active: false,
      step: "welcome",
      completed: false,
      start: () => set({ active: true, step: "welcome", completed: false }),
      skip: () => set({ active: false, step: "done", completed: true }),
      next: () => {
        const step = nextStep(get().step);
        if (step === "done") {
          set({ active: false, step: "done", completed: true });
        } else {
          set({ step });
        }
      },
      goTo: (step) => set({ step }),
      resetForTraining: () => set({ active: true, step: "welcome", completed: false }),
    }),
    { name: "bubblecash-tutorial" }
  )
);