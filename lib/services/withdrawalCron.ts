import { getPaymentService } from "@/lib/services/venopag";

export interface CronProcessResult {
  processed: number;
  failed: number;
  ids: string[];
}

export async function processDueWithdrawals(): Promise<CronProcessResult> {
  const { getSupabaseServiceClient } = await import("@/lib/supabase/server");
  const supabase = getSupabaseServiceClient();
  const now = new Date().toISOString();

  const { data: due, error } = await supabase
    .from("withdrawal_requests")
    .select("id, user_id, amount_cents, venopag_ref, status, is_first_withdrawal")
    .eq("status", "processing")
    .lte("estimated_ready_at", now);

  if (error) throw error;

  let processed = 0;
  let failed = 0;
  const ids: string[] = [];

  for (const row of due ?? []) {
    try {
      let approved = false;
      if (row.venopag_ref?.startsWith("payout_mock_")) {
        approved = true;
      } else if (row.venopag_ref) {
        const status = await getPaymentService().getPaymentStatus(row.venopag_ref);
        approved = status.status === "approved";
      }

      if (!approved) {
        failed += 1;
        continue;
      }

      await supabase
        .from("withdrawal_requests")
        .update({
          status: "completed",
          completed_at: now,
        })
        .eq("id", row.id);

      await supabase
        .from("transactions")
        .update({ status: "completed" })
        .eq("venopag_ref", row.venopag_ref);

      await supabase.from("behavioral_events").insert({
        user_id: row.user_id,
        event_type: "withdrawal_completed",
        payload_json: {
          withdrawal_id: row.id,
          source: "cron",
        },
      });

      processed += 1;
      ids.push(row.id);
    } catch {
      failed += 1;
    }
  }

  return { processed, failed, ids };
}

export async function purgeExpiredPendingRounds(): Promise<number> {
  const { getSupabaseServiceClient } = await import("@/lib/supabase/server");
  const supabase = getSupabaseServiceClient();
  const now = new Date().toISOString();

  const { data, error } = await supabase
    .from("pending_rounds")
    .delete()
    .lt("expires_at", now)
    .select("id");

  if (error) throw error;
  return data?.length ?? 0;
}