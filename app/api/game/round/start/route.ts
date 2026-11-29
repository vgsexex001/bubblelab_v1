import { randomUUID } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getAuthUser } from "@/lib/auth/session";
import {
  DEFAULT_BET_CENTS,
  rollTargetOutcome,
  type PlayerSessionStats,
} from "@/lib/services/houseEdge";
import { getDemoStats, putRound, setDemoStats } from "@/lib/game/roundCache";

async function loadStats(userId: string): Promise<PlayerSessionStats> {
  try {
    const { getSupabaseServiceClient } = await import("@/lib/supabase/server");
    const supabase = getSupabaseServiceClient();
    const { data } = await supabase
      .from("player_session_stats")
      .select("consecutive_losses, consecutive_wins, shots_since_loss")
      .eq("user_id", userId)
      .maybeSingle();
    if (data) {
      return {
        consecutive_losses: data.consecutive_losses,
        consecutive_wins: data.consecutive_wins,
        shots_since_loss: data.shots_since_loss,
      };
    }
  } catch {
    // fallback demo
  }
  const demo = getDemoStats(userId);
  return {
    consecutive_losses: demo.consecutive_losses,
    consecutive_wins: demo.consecutive_wins,
    shots_since_loss: demo.shots_since_loss,
  };
}

export async function POST(request: NextRequest) {
  const user = await getAuthUser();
  const demoHeader = request.headers.get("X-Demo-Session");
  const userKey = user?.id ?? demoHeader ?? "anonymous";

  let body: { betCents?: number; multiplier?: number };
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  const betCents = body.betCents ?? DEFAULT_BET_CENTS;
  const multiplier = body.multiplier ?? 1;

  if (betCents < 50) {
    return NextResponse.json({ error: "Aposta mínima 50 centavos" }, { status: 400 });
  }

  const stats = await loadStats(userKey);

  if (!user) {
    const demo = getDemoStats(userKey);
    if (demo.balance_cents < betCents) {
      return NextResponse.json({ error: "Saldo insuficiente" }, { status: 402 });
    }
    setDemoStats(userKey, { ...demo, balance_cents: demo.balance_cents - betCents });
  } else {
    try {
      const { getSupabaseServiceClient } = await import("@/lib/supabase/server");
      const supabase = getSupabaseServiceClient();
      await supabase.rpc("debit_balance", {
        p_user_id: user.id,
        p_amount_cents: betCents,
      });
    } catch (e) {
      return NextResponse.json(
        { error: e instanceof Error ? e.message : "Falha ao debitar aposta" },
        { status: 402 }
      );
    }
  }

  const targetOutcome = rollTargetOutcome(stats);
  const gameId = randomUUID();

  putRound({
    gameId,
    userKey,
    targetOutcome,
    betCents,
    multiplier,
    createdAt: Date.now(),
  });

  if (user) {
    try {
      const { getSupabaseServiceClient } = await import("@/lib/supabase/server");
      const supabase = getSupabaseServiceClient();
      await supabase.from("games").insert({
        id: gameId,
        user_id: user.id,
        status: "playing",
        target_outcome: targetOutcome,
        multiplier,
      });
      await supabase.from("transactions").insert({
        user_id: user.id,
        type: "loss",
        amount_cents: betCents,
        status: "completed",
        metadata: { phase: "bet", game_id: gameId },
      });
    } catch {
      // cache in-memory ainda válido
    }
  }

  let balanceCents: number | undefined;
  if (!user) {
    balanceCents = getDemoStats(userKey).balance_cents;
  } else {
    try {
      const { getSupabaseServiceClient } = await import("@/lib/supabase/server");
      const supabase = getSupabaseServiceClient();
      const { data: profile } = await supabase
        .from("profiles")
        .select("balance_cents")
        .eq("id", user.id)
        .single();
      balanceCents = profile?.balance_cents;
    } catch {
      // ignore
    }
  }

  return NextResponse.json({
    gameId,
    targetOutcome,
    betCents,
    multiplier,
    balanceCents,
    demoSession: user ? undefined : userKey,
  });
}