// Edge Function: POST { "action": "start" | "resolve", ...payload }
// Deploy: supabase functions deploy game-round --project-ref <ref>
// Secrets: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY (automáticos no hosted)

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

type TargetOutcome = "win" | "loss" | "near_miss" | "jackpot";

interface PlayerSessionStats {
  consecutive_losses: number;
  consecutive_wins: number;
  shots_since_loss: number;
}

const DEFAULT_BET = 100;
const TTL_MS = 10 * 60_000;

function rollTargetOutcome(stats: PlayerSessionStats): TargetOutcome {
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

function payout(outcome: TargetOutcome, multiplier: number): number {
  if (outcome === "jackpot") return Math.round(5000 * multiplier);
  if (outcome === "win") return Math.round(1200 * multiplier);
  return 0;
}

function statsAfter(stats: PlayerSessionStats, outcome: TargetOutcome): PlayerSessionStats {
  const win = outcome === "win" || outcome === "jackpot";
  if (win) {
    return { consecutive_losses: 0, consecutive_wins: stats.consecutive_wins + 1, shots_since_loss: 0 };
  }
  return {
    consecutive_losses: stats.consecutive_losses + 1,
    consecutive_wins: 0,
    shots_since_loss: stats.shots_since_loss + 1,
  };
}

Deno.serve(async (req) => {
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), { status: 405 });
  }

  const url = Deno.env.get("SUPABASE_URL")!;
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const supabase = createClient(url, key);

  const body = await req.json();
  const action = body.action as "start" | "resolve";
  const ownerType = body.ownerType as "user" | "demo";
  const ownerId = body.ownerId as string;

  if (!ownerId || !ownerType) {
    return new Response(JSON.stringify({ error: "ownerId e ownerType obrigatórios" }), { status: 400 });
  }

  if (action === "start") {
    const betCents = body.betCents ?? DEFAULT_BET;
    const multiplier = body.multiplier ?? 1;

    let stats: PlayerSessionStats = { consecutive_losses: 0, consecutive_wins: 0, shots_since_loss: 0 };

    if (ownerType === "user") {
      const { data } = await supabase
        .from("player_session_stats")
        .select("consecutive_losses, consecutive_wins, shots_since_loss")
        .eq("user_id", ownerId)
        .maybeSingle();
      if (data) stats = data as PlayerSessionStats;
      await supabase.rpc("debit_balance", { p_user_id: ownerId, p_amount_cents: betCents });
    } else {
      await supabase.from("demo_sessions").upsert({ id: ownerId });
      const { data } = await supabase.from("demo_sessions").select("*").eq("id", ownerId).single();
      if (data) {
        stats = {
          consecutive_losses: data.consecutive_losses,
          consecutive_wins: data.consecutive_wins,
          shots_since_loss: data.shots_since_loss,
        };
        if (data.near_miss_pending) {
          await supabase.from("behavioral_events").insert({
            event_type: "near_miss_conversion",
            payload_json: { demo_session: ownerId },
          });
        }
        if ((data.balance_cents as number) < betCents) {
          return new Response(JSON.stringify({ error: "Saldo insuficiente" }), { status: 402 });
        }
        await supabase
          .from("demo_sessions")
          .update({
            balance_cents: (data.balance_cents as number) - betCents,
            near_miss_pending: false,
          })
          .eq("id", ownerId);
      }
    }

    const targetOutcome = rollTargetOutcome(stats);
    const gameId = crypto.randomUUID();
    const expiresAt = new Date(Date.now() + TTL_MS).toISOString();

    await supabase.from("pending_rounds").insert({
      id: gameId,
      owner_type: ownerType,
      owner_id: ownerId,
      target_outcome: targetOutcome,
      bet_cents: betCents,
      multiplier,
      expires_at: expiresAt,
    });

    let balanceCents: number | undefined;
    if (ownerType === "demo") {
      const { data } = await supabase
        .from("demo_sessions")
        .select("balance_cents")
        .eq("id", ownerId)
        .single();
      balanceCents = data?.balance_cents;
    } else {
      const { data } = await supabase
        .from("profiles")
        .select("balance_cents")
        .eq("id", ownerId)
        .single();
      balanceCents = data?.balance_cents;
    }

    return new Response(
      JSON.stringify({ gameId, targetOutcome, betCents, multiplier, balanceCents, storage: "postgres" }),
      { headers: { "Content-Type": "application/json" } }
    );
  }

  if (action === "resolve") {
    const gameId = body.gameId as string;
    const { data: row } = await supabase
      .from("pending_rounds")
      .select("*")
      .eq("id", gameId)
      .eq("owner_type", ownerType)
      .eq("owner_id", ownerId)
      .maybeSingle();

    if (!row) {
      return new Response(JSON.stringify({ error: "Rodada inválida" }), { status: 404 });
    }

    const outcome = row.target_outcome as TargetOutcome;
    const mult = Number(row.multiplier);
    const pay = payout(outcome, mult);

    let stats: PlayerSessionStats = { consecutive_losses: 0, consecutive_wins: 0, shots_since_loss: 0 };

    if (ownerType === "user") {
      const { data } = await supabase
        .from("player_session_stats")
        .select("*")
        .eq("user_id", ownerId)
        .maybeSingle();
      if (data) stats = data as PlayerSessionStats;
      const next = statsAfter(stats, outcome);
      await supabase.from("player_session_stats").update(next).eq("user_id", ownerId);
      if (pay > 0) {
        await supabase.rpc("credit_balance", { p_user_id: ownerId, p_amount_cents: pay });
      }
      if (outcome === "near_miss") {
        await supabase.from("behavioral_events").insert({
          user_id: ownerId,
          event_type: "near_miss",
          payload_json: { game_id: gameId },
        });
      }
    } else {
      const { data } = await supabase.from("demo_sessions").select("*").eq("id", ownerId).single();
      if (data) {
        stats = {
          consecutive_losses: data.consecutive_losses,
          consecutive_wins: data.consecutive_wins,
          shots_since_loss: data.shots_since_loss,
        };
        const next = statsAfter(stats, outcome);
        await supabase
          .from("demo_sessions")
          .update({
            ...next,
            balance_cents: (data.balance_cents as number) + pay,
            near_miss_pending: outcome === "near_miss",
          })
          .eq("id", ownerId);
      }
    }

    await supabase.from("pending_rounds").delete().eq("id", gameId);

    return new Response(
      JSON.stringify({ outcome, payoutCents: pay, storage: "postgres" }),
      { headers: { "Content-Type": "application/json" } }
    );
  }

  return new Response(JSON.stringify({ error: "action inválida" }), { status: 400 });
});