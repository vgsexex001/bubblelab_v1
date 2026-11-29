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
  narrationVolume: number;
  entryStakeCents: number;
  dismissInstallBanner: () => void;
  setSoundEnabled: (v: boolean) => void;
  setMusicEnabled: (v: boolean) => void;
  setSfxEnabled: (v: boolean) => void;
  setNarrationEnabled: (v: boolean) => void;
  setNarrationVolume: (v: number) => void;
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
      narrationVolume: 0.92,
      entryStakeCents: 1000,
      dismissInstallBanner: () => set({ installBannerDismissed: true }),
      setSoundEnabled: (v) => set({ soundEnabled: v, sfxEnabled: v, musicEnabled: v }),
      setMusicEnabled: (v) => set({ musicEnabled: v }),
      setSfxEnabled: (v) => set({ sfxEnabled: v }),
      setNarrationEnabled: (v) => set({ narrationEnabled: v }),
      setNarrationVolume: (v) => set({ narrationVolume: Math.min(1, Math.max(0, v)) }),
      setEntryStakeCents: (cents) => set({ entryStakeCents: cents }),
    }),
    { name: "bubblecash-ui" }
  )
);