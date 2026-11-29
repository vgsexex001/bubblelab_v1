import { NextRequest, NextResponse } from "next/server";
import { getAuthUser } from "@/lib/auth/session";
import type { TargetOutcome } from "@/lib/engine/types";
import {
  payoutForOutcome,
  statsAfterOutcome,
} from "@/lib/services/houseEdge";
import {
  deleteRound,
  getDemoStats,
  getRound,
  setDemoStats,
} from "@/lib/game/roundCache";

export async function POST(request: NextRequest) {
  const user = await getAuthUser();
  const demoHeader = request.headers.get("X-Demo-Session");

  let body: { gameId: string; reportedOutcome: TargetOutcome };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }

  const pending = getRound(body.gameId);
  if (!pending) {
    return NextResponse.json({ error: "Rodada expirada ou inválida" }, { status: 404 });
  }

  const userKey = user?.id ?? demoHeader ?? "anonymous";
  if (pending.userKey !== userKey) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 403 });
  }

  const authoritative = pending.targetOutcome;
  const payoutCents = payoutForOutcome(authoritative, pending.multiplier);

  let statsBefore = {
    consecutive_losses: 0,
    consecutive_wins: 0,
    shots_since_loss: 0,
  };

  if (!user) {
    const demo = getDemoStats(userKey);
    statsBefore = {
      consecutive_losses: demo.consecutive_losses,
      consecutive_wins: demo.consecutive_wins,
      shots_since_loss: demo.shots_since_loss,
    };
    const nextStats = statsAfterOutcome(statsBefore, authoritative);
    const balance = demo.balance_cents + payoutCents;
    setDemoStats(userKey, {
      ...nextStats,
      balance_cents: balance,
    });

    if (authoritative === "near_miss") {
      // apenas telemetria em demo — sem persistência
    }

    deleteRound(body.gameId);

    return NextResponse.json({
      outcome: authoritative,
      payoutCents,
      balanceCents: balance,
      reportedMismatch: body.reportedOutcome !== authoritative,
    });
  }

  try {
    const { getSupabaseServiceClient } = await import("@/lib/supabase/server");
    const supabase = getSupabaseServiceClient();

    const { data: ps } = await supabase
      .from("player_session_stats")
      .select("*")
      .eq("user_id", user.id)
      .single();

    if (ps) {
      statsBefore = {
        consecutive_losses: ps.consecutive_losses,
        consecutive_wins: ps.consecutive_wins,
        shots_since_loss: ps.shots_since_loss,
      };
    }

    const nextStats = statsAfterOutcome(statsBefore, authoritative);

    await supabase
      .from("player_session_stats")
      .update({
        consecutive_losses: nextStats.consecutive_losses,
        consecutive_wins: nextStats.consecutive_wins,
        shots_since_loss: nextStats.shots_since_loss,
        updated_at: new Date().toISOString(),
      })
      .eq("user_id", user.id);

    if (payoutCents > 0) {
      await supabase.rpc("credit_balance", {
        p_user_id: user.id,
        p_amount_cents: payoutCents,
      });
      await supabase.from("transactions").insert({
        user_id: user.id,
        type: authoritative === "jackpot" ? "win" : "win",
        amount_cents: payoutCents,
        status: "completed",
        metadata: { game_id: body.gameId, outcome: authoritative },
      });
    }

    await supabase
      .from("games")
      .update({
        status: authoritative === "loss" || authoritative === "near_miss" ? "lost" : "won",
        payout_cents: payoutCents,
        ended_at: new Date().toISOString(),
        score: payoutCents,
      })
      .eq("id", body.gameId);

    if (authoritative === "near_miss") {
      await supabase.from("behavioral_events").insert({
        user_id: user.id,
        event_type: "near_miss",
        payload_json: { game_id: body.gameId },
      });
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("balance_cents")
      .eq("id", user.id)
      .single();

    deleteRound(body.gameId);

    return NextResponse.json({
      outcome: authoritative,
      payoutCents,
      balanceCents: profile?.balance_cents,
      reportedMismatch: body.reportedOutcome !== authoritative,
    });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Falha ao resolver rodada" },
      { status: 500 }
    );
  }
}