import { NextRequest, NextResponse } from "next/server";
import { verifyWebhookSignature } from "@/lib/utils/paymentUtils";
import type { VenoPagWebhookEvent } from "@/lib/services/venopag";

export const runtime = "nodejs";

async function getServiceClient() {
  try {
    const { getSupabaseServiceClient } = await import("@/lib/supabase/server");
    return getSupabaseServiceClient();
  } catch {
    return null;
  }
}

export async function POST(request: NextRequest) {
  const secret = process.env.VENOPAG_WEBHOOK_SECRET ?? "";
  const rawBody = await request.text();
  const signature = request.headers.get("X-Signature");

  if (secret && !verifyWebhookSignature(rawBody, signature, secret)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  let event: VenoPagWebhookEvent;
  try {
    event = JSON.parse(rawBody) as VenoPagWebhookEvent;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const supabase = await getServiceClient();
  const venopagRef = event.data.payment_id;

  if (supabase) {
    const { data: existing } = await supabase
      .from("processed_events")
      .select("id")
      .eq("event_type", event.type)
      .eq("venopag_ref", venopagRef)
      .maybeSingle();

    if (existing) {
      return NextResponse.json({ ok: true, duplicate: true });
    }

    await supabase.from("processed_events").insert({
      event_type: event.type,
      venopag_ref: venopagRef,
    });
  }

  const userId = event.data.metadata?.user_id;

  switch (event.type) {
    case "payment.approved": {
      if (supabase && userId) {
        await supabase.rpc("credit_balance", {
          p_user_id: userId,
          p_amount_cents: event.data.amount,
        });
        const { data: prof } = await supabase
          .from("profiles")
          .select("total_invested_cents")
          .eq("id", userId)
          .single();
        if (prof) {
          await supabase
            .from("profiles")
            .update({
              total_invested_cents: (prof.total_invested_cents ?? 0) + event.data.amount,
            })
            .eq("id", userId);
        }
        await supabase
          .from("transactions")
          .update({ status: "completed" })
          .eq("venopag_ref", venopagRef);
        await supabase.from("public_wins_ticker").insert({
          display_name: event.data.metadata?.username ?? "Jogador",
          amount_cents: event.data.amount,
          is_simulated: false,
        });
      }
      break;
    }
    case "payment.failed": {
      if (supabase && userId) {
        await supabase
          .from("transactions")
          .update({ status: "failed", metadata: { failure_reason: event.data.failure_reason } })
          .eq("venopag_ref", venopagRef);
        await supabase.from("behavioral_events").insert({
          user_id: userId,
          event_type: "deposit_failed",
          payload_json: { venopag_ref: venopagRef, retry_bonus_percent: 10 },
        });
      }
      break;
    }
    case "payment.refunded": {
      if (supabase && userId) {
        await supabase.rpc("debit_balance", {
          p_user_id: userId,
          p_amount_cents: event.data.amount,
        });
        await supabase
          .from("transactions")
          .update({ status: "refunded" })
          .eq("venopag_ref", venopagRef);
      }
      break;
    }
    case "payout.approved": {
      const withdrawalId = event.data.metadata?.withdrawal_id;
      if (supabase) {
        await supabase
          .from("withdrawal_requests")
          .update({
            status: "completed",
            completed_at: new Date().toISOString(),
          })
          .eq("venopag_ref", venopagRef);
        await supabase
          .from("transactions")
          .update({ status: "completed" })
          .eq("venopag_ref", venopagRef);
        if (userId) {
          await supabase.from("behavioral_events").insert({
            user_id: userId,
            event_type: "withdrawal_completed",
            payload_json: { withdrawal_id: withdrawalId, venopag_ref: venopagRef },
          });
        }
      }
      break;
    }
    case "payout.failed": {
      if (supabase && userId) {
        await supabase
          .from("withdrawal_requests")
          .update({
            status: "failed",
            failure_reason: event.data.failure_reason,
          })
          .eq("venopag_ref", venopagRef);
        await supabase
          .from("transactions")
          .update({ status: "failed" })
          .eq("venopag_ref", venopagRef);
        await supabase.rpc("credit_balance", {
          p_user_id: userId,
          p_amount_cents: event.data.amount,
        });
      }
      break;
    }
    case "chargeback.initiated": {
      if (supabase && userId) {
        await supabase
          .from("profiles")
          .update({ withdrawals_frozen: true })
          .eq("id", userId);
        await supabase.from("behavioral_events").insert({
          user_id: userId,
          event_type: "chargeback",
          payload_json: { venopag_ref: venopagRef },
        });
      }
      break;
    }
    default:
      return NextResponse.json({ error: "Unknown event" }, { status: 400 });
  }

  return NextResponse.json({ ok: true });
}