import type { TargetOutcome } from "@/lib/engine/types";

export interface PlayerSessionStats {
  consecutive_losses: number;
  consecutive_wins: number;
  shots_since_loss: number;
}

export const DEFAULT_BET_CENTS = 100;

export const PAYOUT_BASE_WIN_CENTS = 1200;
export const PAYOUT_JACKPOT_CENTS = 5000;

/** RNG determinado no servidor — não expor pesos ao cliente. */
export function rollTargetOutcome(stats: PlayerSessionStats): TargetOutcome {
  if (stats.shots_since_loss === 1) {
    const r = Math.random();
    if (r < 0.05) return "jackpot";
    if (r < 0.28) return "win";
    if (r < 0.38) return "near_miss";
    return "loss";
  }

  if (stats.consecutive_losses >= 10) {
    return Math.random() < 0.35 ? "jackpot" : "win";
  }

  if (stats.consecutive_wins >= 5) {
    const r = Math.random();
    if (r < 0.52) return "loss";
    if (r < 0.62) return "near_miss";
    if (r < 0.88) return "win";
    return "jackpot";
  }

  const r = Math.random();
  if (r < 0.1) return "near_miss";
  if (r < 0.4) return "win";
  return "loss";
}

export function payoutForOutcome(
  outcome: TargetOutcome,
  multiplier: number
): number {
  if (outcome === "jackpot") {
    return Math.round(PAYOUT_JACKPOT_CENTS * multiplier);
  }
  if (outcome === "win") {
    return Math.round(PAYOUT_BASE_WIN_CENTS * multiplier);
  }
  return 0;
}

export function statsAfterOutcome(
  stats: PlayerSessionStats,
  outcome: TargetOutcome
): PlayerSessionStats {
  const isWin = outcome === "win" || outcome === "jackpot";
  if (isWin) {
    return {
      consecutive_losses: 0,
      consecutive_wins: stats.consecutive_wins + 1,
      shots_since_loss: 0,
    };
  }
  return {
    consecutive_losses: stats.consecutive_losses + 1,
    consecutive_wins: 0,
    shots_since_loss: stats.shots_since_loss + 1,
  };
}