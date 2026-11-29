import type { TargetOutcome } from "@/lib/engine/types";
import { demoSessionHeaders } from "@/lib/api/demoSession";

export interface StartRoundResponse {
  gameId: string;
  targetOutcome: TargetOutcome;
  betCents: number;
  multiplier: number;
  balanceCents?: number;
  demoSession?: string;
}

export async function startRound(multiplier: number): Promise<StartRoundResponse> {
  const res = await fetch("/api/game/round/start", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...demoSessionHeaders() },
    body: JSON.stringify({ multiplier }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error ?? "Falha ao iniciar rodada");
  }
  return data as StartRoundResponse;
}

export async function resolveRound(
  gameId: string,
  reportedOutcome: TargetOutcome
): Promise<{ outcome: TargetOutcome; payoutCents: number; balanceCents?: number }> {
  const res = await fetch("/api/game/round/resolve", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...demoSessionHeaders() },
    body: JSON.stringify({ gameId, reportedOutcome }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error ?? "Falha ao resolver rodada");
  }
  return data;
}