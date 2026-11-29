import { create } from "zustand";
import type { TargetOutcome } from "@/lib/engine/types";

export type HeatTier = 1 | 2 | 5;

interface GameStore {
  balanceCents: number;
  level: number;
  levelProgressPercent: number;
  multiplier: HeatTier;
  heatStreak: number;
  targetOutcome: TargetOutcome;
  gameId: string | null;
  roundLoading: boolean;
  isDepositOpen: boolean;
  isWithdrawOpen: boolean;
  showQuitModal: boolean;
  totalInvestedCents: number;
  sessionScore: number;
  nearMissActive: boolean;

  setBalance: (cents: number) => void;
  setGameId: (id: string | null) => void;
  setRoundLoading: (v: boolean) => void;
  applyProfile: (p: {
    balance_cents: number;
    total_invested_cents?: number;
  }) => void;
  openDeposit: () => void;
  closeDeposit: () => void;
  openWithdraw: () => void;
  closeWithdraw: () => void;
  bumpHeat: () => void;
  crashHeat: () => void;
  setTargetOutcome: (o: TargetOutcome) => void;
  setLevelProgress: (pct: number) => void;
  setShowQuitModal: (v: boolean) => void;
}

function heatFromStreak(streak: number): HeatTier {
  if (streak >= 5) return 5;
  if (streak >= 3) return 2;
  return 1;
}

export const useGameStore = create<GameStore>((set, get) => ({
  balanceCents: 14200,
  level: 7,
  levelProgressPercent: 85,
  multiplier: 1,
  heatStreak: 0,
  targetOutcome: "win",
  gameId: null,
  roundLoading: true,
  isDepositOpen: false,
  isWithdrawOpen: false,
  showQuitModal: false,
  totalInvestedCents: 15000,
  sessionScore: 0,
  nearMissActive: false,

  setBalance: (cents) => set({ balanceCents: cents }),
  setGameId: (id) => set({ gameId: id }),
  setRoundLoading: (v) => set({ roundLoading: v }),
  applyProfile: (p) =>
    set({
      balanceCents: p.balance_cents,
      totalInvestedCents: p.total_invested_cents ?? get().totalInvestedCents,
    }),
  openDeposit: () => set({ isDepositOpen: true }),
  closeDeposit: () => set({ isDepositOpen: false }),
  openWithdraw: () => set({ isWithdrawOpen: true }),
  closeWithdraw: () => set({ isWithdrawOpen: false }),

  bumpHeat: () => {
    const streak = get().heatStreak + 1;
    set({
      heatStreak: streak,
      multiplier: heatFromStreak(streak),
    });
  },

  crashHeat: () =>
    set({
      heatStreak: 0,
      multiplier: 1,
    }),

  setTargetOutcome: (o) => set({ targetOutcome: o }),
  setLevelProgress: (pct) => set({ levelProgressPercent: Math.min(100, Math.max(0, pct)) }),
  setShowQuitModal: (v) => set({ showQuitModal: v }),
}));