import type { TargetOutcome } from "@/lib/engine/types";
import type { PlayerSessionStats } from "@/lib/services/houseEdge";

export type RoundOwner =
  | { type: "user"; id: string }
  | { type: "demo"; id: string };

export interface PendingRoundRow {
  id: string;
  owner_type: string;
  owner_id: string;
  target_outcome: TargetOutcome;
  bet_cents: number;
  multiplier: number;
  expires_at: string;
}

const ROUND_TTL_MS = 10 * 60_000;

async function getSupabase() {
  const { getSupabaseServiceClient } = await import("@/lib/supabase/server");
  return getSupabaseServiceClient();
}

export async function hasServiceDb(): Promise<boolean> {
  try {
    await getSupabase();
    return true;
  } catch {
    return false;
  }
}

export async function loadStats(owner: RoundOwner): Promise<PlayerSessionStats | null> {
  const supabase = await getSupabase();
  if (owner.type === "user") {
    const { data } = await supabase
      .from("player_session_stats")
      .select("consecutive_losses, consecutive_wins, shots_since_loss")
      .eq("user_id", owner.id)
      .maybeSingle();
    if (!data) {
      return { consecutive_losses: 0, consecutive_wins: 0, shots_since_loss: 0 };
    }
    return {
      consecutive_losses: data.consecutive_losses,
      consecutive_wins: data.consecutive_wins,
      shots_since_loss: data.shots_since_loss,
    };
  }

  const { data } = await supabase
    .from("demo_sessions")
    .select("consecutive_losses, consecutive_wins, shots_since_loss")
    .eq("id", owner.id)
    .maybeSingle();

  if (!data) {
    return { consecutive_losses: 0, consecutive_wins: 0, shots_since_loss: 0 };
  }
  return {
    consecutive_losses: data.consecutive_losses,
    consecutive_wins: data.consecutive_wins,
    shots_since_loss: data.shots_since_loss,
  };
}

export async function ensureDemoSession(demoId: string) {
  const supabase = await getSupabase();
  const { data } = await supabase.from("demo_sessions").select("id").eq("id", demoId).maybeSingle();
  if (data) return;
  await supabase.from("demo_sessions").insert({ id: demoId });
}

export async function getDemoBalance(demoId: string): Promise<number> {
  await ensureDemoSession(demoId);
  const supabase = await getSupabase();
  const { data } = await supabase
    .from("demo_sessions")
    .select("balance_cents")
    .eq("id", demoId)
    .single();
  return data?.balance_cents ?? 14200;
}

export async function debitDemo(demoId: string, betCents: number) {
  await ensureDemoSession(demoId);
  const supabase = await getSupabase();
  const balance = await getDemoBalance(demoId);
  if (balance < betCents) {
    throw new Error("Saldo insuficiente");
  }
  await supabase
    .from("demo_sessions")
    .update({ balance_cents: balance - betCents, updated_at: new Date().toISOString() })
    .eq("id", demoId);
}

export async function creditDemo(demoId: string, cents: number) {
  const supabase = await getSupabase();
  const balance = await getDemoBalance(demoId);
  await supabase
    .from("demo_sessions")
    .update({
      balance_cents: balance + cents,
      updated_at: new Date().toISOString(),
    })
    .eq("id", demoId);
}

export async function saveDemoStats(
  demoId: string,
  stats: PlayerSessionStats & { near_miss_pending?: boolean }
) {
  const supabase = await getSupabase();
  await ensureDemoSession(demoId);
  await supabase
    .from("demo_sessions")
    .update({
      consecutive_losses: stats.consecutive_losses,
      consecutive_wins: stats.consecutive_wins,
      shots_since_loss: stats.shots_since_loss,
      near_miss_pending: stats.near_miss_pending ?? false,
      updated_at: new Date().toISOString(),
    })
    .eq("id", demoId);
}

export async function getDemoNearMissPending(demoId: string): Promise<boolean> {
  const supabase = await getSupabase();
  const { data } = await supabase
    .from("demo_sessions")
    .select("near_miss_pending")
    .eq("id", demoId)
    .maybeSingle();
  return Boolean(data?.near_miss_pending);
}

export async function insertPendingRound(params: {
  gameId: string;
  owner: RoundOwner;
  targetOutcome: TargetOutcome;
  betCents: number;
  multiplier: number;
}) {
  const supabase = await getSupabase();
  const expiresAt = new Date(Date.now() + ROUND_TTL_MS).toISOString();
  const { error } = await supabase.from("pending_rounds").insert({
    id: params.gameId,
    owner_type: params.owner.type,
    owner_id: params.owner.id,
    target_outcome: params.targetOutcome,
    bet_cents: params.betCents,
    multiplier: params.multiplier,
    expires_at: expiresAt,
  });
  if (error) throw error;
}

export async function fetchPendingRound(
  gameId: string,
  owner: RoundOwner
): Promise<PendingRoundRow | null> {
  const supabase = await getSupabase();
  const { data, error } = await supabase
    .from("pending_rounds")
    .select("*")
    .eq("id", gameId)
    .eq("owner_type", owner.type)
    .eq("owner_id", owner.id)
    .maybeSingle();

  if (error || !data) return null;
  if (new Date(data.expires_at).getTime() < Date.now()) {
    await supabase.from("pending_rounds").delete().eq("id", gameId);
    return null;
  }
  return data as PendingRoundRow;
}

export async function deletePendingRound(gameId: string) {
  const supabase = await getSupabase();
  await supabase.from("pending_rounds").delete().eq("id", gameId);
}

export async function logNearMissConversion(owner: RoundOwner) {
  const supabase = await getSupabase();
  if (owner.type === "user") {
    await supabase.from("behavioral_events").insert({
      user_id: owner.id,
      event_type: "near_miss_conversion",
      payload_json: { source: "round_start" },
    });
    return;
  }
  await supabase.from("behavioral_events").insert({
    user_id: null,
    event_type: "near_miss_conversion",
    payload_json: { demo_session: owner.id },
  });
}

export async function userHadRecentNearMiss(userId: string): Promise<boolean> {
  const supabase = await getSupabase();
  const since = new Date(Date.now() - 15 * 60_000).toISOString();
  const { data } = await supabase
    .from("behavioral_events")
    .select("id")
    .eq("user_id", userId)
    .eq("event_type", "near_miss")
    .gte("timestamp", since)
    .limit(1);
  if (data?.length) return true;

  const { data: games } = await supabase
    .from("games")
    .select("id")
    .eq("user_id", userId)
    .eq("target_outcome", "near_miss")
    .gte("ended_at", since)
    .limit(1);
  return Boolean(games?.length);
}