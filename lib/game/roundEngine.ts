import { randomUUID } from "crypto";
import type { TargetOutcome } from "@/lib/engine/types";
import {
  DEFAULT_BET_CENTS,
  payoutForOutcome,
  rollTargetOutcome,
  statsAfterOutcome,
} from "@/lib/services/houseEdge";
import {
  creditDemo,
  debitDemo,
  deletePendingRound,
  fetchPendingRound,
  getDemoBalance,
  getDemoNearMissPending,
  insertPendingRound,
  loadStats,
  logNearMissConversion,
  saveDemoStats,
  userHadRecentNearMiss,
  type RoundOwner,
} from "@/lib/game/roundRepository";
import {
  deleteRound,
  getDemoStats,
  getRound,
  putRound,
  setDemoStats,
} from "@/lib/game/roundCache";

export interface StartRoundInput {
  owner: RoundOwner;
  betCents?: number;
  multiplier?: number;
  persistInDb: boolean;
}

export interface StartRoundResult {
  gameId: string;
  targetOutcome: TargetOutcome;
  betCents: number;
  multiplier: number;
  balanceCents?: number;
}

export async function engineStartRound(input: StartRoundInput): Promise<StartRoundResult> {
  const betCents = input.betCents ?? DEFAULT_BET_CENTS;
  const multiplier = input.multiplier ?? 1;

  if (betCents < 50) {
    throw new Error("Aposta mínima 50 centavos");
  }

  const stats = input.persistInDb
    ? (await loadStats(input.owner)) ?? {
        consecutive_losses: 0,
        consecutive_wins: 0,
        shots_since_loss: 0,
      }
    : getDemoStats(input.owner.id);

  if (input.persistInDb) {
    if (input.owner.type === "demo") {
      const hadNearMiss = await getDemoNearMissPending(input.owner.id);
      if (hadNearMiss) {
        await logNearMissConversion(input.owner);
        await saveDemoStats(input.owner.id, {
          ...stats,
          near_miss_pending: false,
        });
      }
      await debitDemo(input.owner.id, betCents);
    } else {
      const hadNearMiss = await userHadRecentNearMiss(input.owner.id);
      if (hadNearMiss) {
        await logNearMissConversion(input.owner);
      }
      const { getSupabaseServiceClient } = await import("@/lib/supabase/server");
      const supabase = getSupabaseServiceClient();
      await supabase.rpc("debit_balance", {
        p_user_id: input.owner.id,
        p_amount_cents: betCents,
      });
    }
  } else if (input.owner.type === "demo") {
    const demo = getDemoStats(input.owner.id);
    if (demo.balance_cents < betCents) throw new Error("Saldo insuficiente");
    setDemoStats(input.owner.id, { ...demo, balance_cents: demo.balance_cents - betCents });
  }

  const targetOutcome = rollTargetOutcome(stats);
  const gameId = randomUUID();

  if (input.persistInDb) {
    await insertPendingRound({
      gameId,
      owner: input.owner,
      targetOutcome,
      betCents,
      multiplier,
    });

    if (input.owner.type === "user") {
      const { getSupabaseServiceClient } = await import("@/lib/supabase/server");
      const supabase = getSupabaseServiceClient();
      await supabase.from("games").insert({
        id: gameId,
        user_id: input.owner.id,
        status: "playing",
        target_outcome: targetOutcome,
        multiplier,
      });
      await supabase.from("transactions").insert({
        user_id: input.owner.id,
        type: "loss",
        amount_cents: betCents,
        status: "completed",
        metadata: { phase: "bet", game_id: gameId },
      });
    }
  } else {
    putRound({
      gameId,
      userKey: input.owner.id,
      targetOutcome,
      betCents,
      multiplier,
      createdAt: Date.now(),
    });
  }

  let balanceCents: number | undefined;
  if (input.persistInDb) {
    if (input.owner.type === "demo") {
      balanceCents = await getDemoBalance(input.owner.id);
    } else {
      const { getSupabaseServiceClient } = await import("@/lib/supabase/server");
      const supabase = getSupabaseServiceClient();
      const { data: profile } = await supabase
        .from("profiles")
        .select("balance_cents")
        .eq("id", input.owner.id)
        .single();
      balanceCents = profile?.balance_cents;
    }
  } else {
    balanceCents = getDemoStats(input.owner.id).balance_cents;
  }

  return { gameId, targetOutcome, betCents, multiplier, balanceCents };
}

export interface ResolveRoundInput {
  owner: RoundOwner;
  gameId: string;
  reportedOutcome: TargetOutcome;
  persistInDb: boolean;
}

export async function engineResolveRound(input: ResolveRoundInput) {
  let pendingTarget: TargetOutcome;
  let betMultiplier = 1;

  if (input.persistInDb) {
    const row = await fetchPendingRound(input.gameId, input.owner);
    if (!row) throw new Error("Rodada expirada ou inválida");
    pendingTarget = row.target_outcome;
    betMultiplier = Number(row.multiplier);
  } else {
    const pending = getRound(input.gameId);
    if (!pending || pending.userKey !== input.owner.id) {
      throw new Error("Rodada expirada ou inválida");
    }
    pendingTarget = pending.targetOutcome;
    betMultiplier = pending.multiplier;
  }

  const payoutCents = payoutForOutcome(pendingTarget, betMultiplier);

  if (input.persistInDb) {
    const stats =
      (await loadStats(input.owner)) ?? {
        consecutive_losses: 0,
        consecutive_wins: 0,
        shots_since_loss: 0,
      };
    const nextStats = statsAfterOutcome(stats, pendingTarget);

    if (input.owner.type === "demo") {
      await creditDemo(input.owner.id, payoutCents);
      await saveDemoStats(input.owner.id, {
        ...nextStats,
        near_miss_pending: pendingTarget === "near_miss",
      });
    } else {
      const { getSupabaseServiceClient } = await import("@/lib/supabase/server");
      const supabase = getSupabaseServiceClient();
      await supabase
        .from("player_session_stats")
        .update({
          consecutive_losses: nextStats.consecutive_losses,
          consecutive_wins: nextStats.consecutive_wins,
          shots_since_loss: nextStats.shots_since_loss,
          updated_at: new Date().toISOString(),
        })
        .eq("user_id", input.owner.id);

      if (payoutCents > 0) {
        await supabase.rpc("credit_balance", {
          p_user_id: input.owner.id,
          p_amount_cents: payoutCents,
        });
        await supabase.from("transactions").insert({
          user_id: input.owner.id,
          type: "win",
          amount_cents: payoutCents,
          status: "completed",
          metadata: { game_id: input.gameId, outcome: pendingTarget },
        });
      }

      await supabase
        .from("games")
        .update({
          status:
            pendingTarget === "loss" || pendingTarget === "near_miss" ? "lost" : "won",
          payout_cents: payoutCents,
          ended_at: new Date().toISOString(),
          score: payoutCents,
        })
        .eq("id", input.gameId);

      if (pendingTarget === "near_miss") {
        await supabase.from("behavioral_events").insert({
          user_id: input.owner.id,
          event_type: "near_miss",
          payload_json: { game_id: input.gameId },
        });
      }
    }

    await deletePendingRound(input.gameId);

    let balanceCents: number | undefined;
    if (input.owner.type === "demo") {
      balanceCents = await getDemoBalance(input.owner.id);
    } else {
      const { getSupabaseServiceClient } = await import("@/lib/supabase/server");
      const supabase = getSupabaseServiceClient();
      const { data: profile } = await supabase
        .from("profiles")
        .select("balance_cents")
        .eq("id", input.owner.id)
        .single();
      balanceCents = profile?.balance_cents;
    }

    return {
      outcome: pendingTarget,
      payoutCents,
      balanceCents,
      reportedMismatch: input.reportedOutcome !== pendingTarget,
    };
  }

  const demo = getDemoStats(input.owner.id);
  const nextStats = statsAfterOutcome(
    {
      consecutive_losses: demo.consecutive_losses,
      consecutive_wins: demo.consecutive_wins,
      shots_since_loss: demo.shots_since_loss,
    },
    pendingTarget
  );
  const balance = demo.balance_cents + payoutCents;
  setDemoStats(input.owner.id, { ...nextStats, balance_cents: balance });
  deleteRound(input.gameId);

  return {
    outcome: pendingTarget,
    payoutCents,
    balanceCents: balance,
    reportedMismatch: input.reportedOutcome !== pendingTarget,
  };
}