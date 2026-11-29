import { randomUUID } from "crypto";
import { getPaymentService } from "@/lib/services/venopag";
import { generateIdempotencyKey, MIN_WITHDRAWAL_CENTS } from "@/lib/utils/paymentUtils";

const SECURITY_DELAY_MS = Number(process.env.WITHDRAW_SECURITY_DELAY_MS ?? 24 * 60 * 60_000);

function securityDelayMs(): number {
  if (process.env.WITHDRAW_FAST_DEV === "true" || process.env.NODE_ENV === "development") {
    return 2 * 60_000;
  }
  return SECURITY_DELAY_MS;
}

async function getSupabase() {
  const { getSupabaseServiceClient } = await import("@/lib/supabase/server");
  return getSupabaseServiceClient();
}

export interface WithdrawEligibility {
  canWithdraw: boolean;
  reason?: string;
  minWithdrawalCents: number;
  balanceCents: number;
  gapToMinCents: number;
  withdrawalsFrozen: boolean;
  isFirstWithdrawal: boolean;
  hasPendingWithdrawal: boolean;
}

export async function getWithdrawEligibility(userId: string): Promise<WithdrawEligibility> {
  const supabase = await getSupabase();
  const { data: profile } = await supabase
    .from("profiles")
    .select("balance_cents, withdrawals_frozen")
    .eq("id", userId)
    .single();

  const balanceCents = profile?.balance_cents ?? 0;
  const frozen = Boolean(profile?.withdrawals_frozen);
  const gapToMinCents = Math.max(0, MIN_WITHDRAWAL_CENTS - balanceCents);

  const { count: completedCount } = await supabase
    .from("withdrawal_requests")
    .select("*", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("status", "completed");

  const { count: pendingCount } = await supabase
    .from("withdrawal_requests")
    .select("*", { count: "exact", head: true })
    .eq("user_id", userId)
    .in("status", ["pending", "processing"]);

  const isFirstWithdrawal = (completedCount ?? 0) === 0;
  const hasPendingWithdrawal = (pendingCount ?? 0) > 0;

  let canWithdraw = true;
  let reason: string | undefined;

  if (frozen) {
    canWithdraw = false;
    reason = "Saques bloqueados por verificação de segurança.";
  } else if (hasPendingWithdrawal) {
    canWithdraw = false;
    reason = "Você já tem um saque em processamento.";
  } else if (balanceCents < MIN_WITHDRAWAL_CENTS) {
    canWithdraw = false;
    reason = `Mínimo de saque: R$ ${(MIN_WITHDRAWAL_CENTS / 100).toFixed(2)}.`;
  }

  return {
    canWithdraw,
    reason,
    minWithdrawalCents: MIN_WITHDRAWAL_CENTS,
    balanceCents,
    gapToMinCents,
    withdrawalsFrozen: frozen,
    isFirstWithdrawal,
    hasPendingWithdrawal,
  };
}

export async function requestWithdrawal(params: {
  userId: string;
  amountCents: number;
  pixKey: string;
  webhookOrigin: string; // URL pública com HTTPS (NEXT_PUBLIC_APP_URL)
  customerEmail: string;
}) {
  const trimmedPix = params.pixKey.trim();
  if (!trimmedPix) {
    throw new Error("Chave PIX obrigatória");
  }

  const eligibility = await getWithdrawEligibility(params.userId);
  if (!eligibility.canWithdraw) {
    throw new Error(eligibility.reason ?? "Saque indisponível");
  }

  if (params.amountCents < MIN_WITHDRAWAL_CENTS) {
    throw new Error(`Valor mínimo: ${MIN_WITHDRAWAL_CENTS / 100} BRL`);
  }

  if (params.amountCents > eligibility.balanceCents) {
    throw new Error("Saldo insuficiente");
  }

  const supabase = await getSupabase();
  const withdrawalId = randomUUID();
  const idempotencyKey = generateIdempotencyKey();
  const isFirst = eligibility.isFirstWithdrawal;
  const estimatedReadyAt = isFirst
    ? new Date(Date.now() + securityDelayMs()).toISOString()
    : new Date().toISOString();

  try {
    await supabase.rpc("debit_balance", {
      p_user_id: params.userId,
      p_amount_cents: params.amountCents,
    });
  } catch {
    throw new Error("Saldo insuficiente");
  }

  let payout;
  try {
    payout = await getPaymentService().createPayout({
    amountCents: params.amountCents,
    pixKey: trimmedPix,
    metadata: {
      user_id: params.userId,
      withdrawal_id: withdrawalId,
      transaction_type: "withdrawal",
      first_withdrawal: isFirst ? "true" : "false",
    },
    webhookUrl: `${params.webhookOrigin}/api/webhooks/venopag`,
      idempotencyKey,
    });
  } catch (e) {
    await supabase.rpc("credit_balance", {
      p_user_id: params.userId,
      p_amount_cents: params.amountCents,
    });
    throw e;
  }

  const initialStatus =
    payout.status === "approved" && !isFirst ? "completed" : "processing";

  await supabase.from("withdrawal_requests").insert({
    id: withdrawalId,
    user_id: params.userId,
    amount_cents: params.amountCents,
    pix_key: trimmedPix,
    status: initialStatus,
    venopag_ref: payout.id,
    idempotency_key: idempotencyKey,
    is_first_withdrawal: isFirst,
    estimated_ready_at: estimatedReadyAt,
    completed_at: initialStatus === "completed" ? new Date().toISOString() : null,
  });

  await supabase.from("transactions").insert({
    user_id: params.userId,
    type: "withdrawal",
    amount_cents: params.amountCents,
    currency: "BRL",
    payment_provider: "venopag",
    venopag_ref: payout.id,
    idempotency_key: idempotencyKey,
    status: initialStatus === "completed" ? "completed" : "processing",
    metadata: {
      withdrawal_id: withdrawalId,
      pix_key_hint: trimmedPix.slice(0, 4) + "***",
    },
  });

  const { data: profile } = await supabase
    .from("profiles")
    .select("balance_cents")
    .eq("id", params.userId)
    .single();

  return {
    withdrawalId,
    venopagRef: payout.id,
    status: initialStatus,
    isFirstWithdrawal: isFirst,
    estimatedReadyAt,
    balanceCents: profile?.balance_cents,
    message: isFirst
      ? "Primeiro saque em análise de segurança. Prazo estimado aplicado."
      : initialStatus === "completed"
        ? "Saque enviado via PIX."
        : "Saque em processamento.",
  };
}