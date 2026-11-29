import type { TargetOutcome } from "@/lib/engine/types";

export interface PendingRound {
  gameId: string;
  userKey: string;
  targetOutcome: TargetOutcome;
  betCents: number;
  multiplier: number;
  createdAt: number;
}

const TTL_MS = 10 * 60_000;
const store = new Map<string, PendingRound>();

export function putRound(round: PendingRound) {
  store.set(round.gameId, round);
}

export function getRound(gameId: string): PendingRound | undefined {
  const r = store.get(gameId);
  if (!r) return undefined;
  if (Date.now() - r.createdAt > TTL_MS) {
    store.delete(gameId);
    return undefined;
  }
  return r;
}

export function deleteRound(gameId: string) {
  store.delete(gameId);
}

export interface DemoPlayerStats {
  consecutive_losses: number;
  consecutive_wins: number;
  shots_since_loss: number;
  balance_cents: number;
}

const demoStats = new Map<string, DemoPlayerStats>();

export function getDemoStats(userKey: string): DemoPlayerStats {
  if (!demoStats.has(userKey)) {
    demoStats.set(userKey, {
      consecutive_losses: 0,
      consecutive_wins: 0,
      shots_since_loss: 0,
      balance_cents: 14200,
    });
  }
  return demoStats.get(userKey)!;
}

export function setDemoStats(userKey: string, stats: DemoPlayerStats) {
  demoStats.set(userKey, stats);
}