"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

interface UiStore {
  installBannerDismissed: boolean;
  /** legado: liga/desliga SFX + música */
  soundEnabled: boolean;
  musicEnabled: boolean;
  sfxEnabled: boolean;
  narrationEnabled: boolean;
  entryStakeCents: number;
  dismissInstallBanner: () => void;
  setSoundEnabled: (v: boolean) => void;
  setMusicEnabled: (v: boolean) => void;
  setSfxEnabled: (v: boolean) => void;
  setNarrationEnabled: (v: boolean) => void;
  setEntryStakeCents: (cents: number) => void;
}

export const useUiStore = create<UiStore>()(
  persist(
    (set) => ({
      installBannerDismissed: false,
      soundEnabled: true,
      musicEnabled: false,
      sfxEnabled: true,
      narrationEnabled: true,
      entryStakeCents: 1000,
      dismissInstallBanner: () => set({ installBannerDismissed: true }),
      setSoundEnabled: (v) => set({ soundEnabled: v, sfxEnabled: v, musicEnabled: v }),
      setMusicEnabled: (v) => set({ musicEnabled: v }),
      setSfxEnabled: (v) => set({ sfxEnabled: v }),
      setNarrationEnabled: (v) => set({ narrationEnabled: v }),
      setEntryStakeCents: (cents) => set({ entryStakeCents: cents }),
    }),
    { name: "bubblecash-ui" }
  )
);