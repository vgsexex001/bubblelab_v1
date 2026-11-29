"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

interface UiStore {
  installBannerDismissed: boolean;
  soundEnabled: boolean;
  entryStakeCents: number;
  dismissInstallBanner: () => void;
  setSoundEnabled: (v: boolean) => void;
  setEntryStakeCents: (cents: number) => void;
}

export const useUiStore = create<UiStore>()(
  persist(
    (set) => ({
      installBannerDismissed: false,
      soundEnabled: true,
      entryStakeCents: 1000,
      dismissInstallBanner: () => set({ installBannerDismissed: true }),
      setSoundEnabled: (v) => set({ soundEnabled: v }),
      setEntryStakeCents: (cents) => set({ entryStakeCents: cents }),
    }),
    { name: "bubblecash-ui" }
  )
);