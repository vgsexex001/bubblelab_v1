import { NextRequest, NextResponse } from "next/server";
import { getAuthUser } from "@/lib/auth/session";
import { getPublicAppUrl } from "@/lib/env";
import { getPaymentService } from "@/lib/services/venopag";
import { generateIdempotencyKey, type PaymentMethod } from "@/lib/utils/paymentUtils";

export async function POST(request: NextRequest) {
  let body: {
    amountCents: number;
    method: PaymentMethod;
    packId?: string;
    userId?: string;
    customer?: { name: string; email: string; cpf: string };
  };

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }

  if (!body.amountCents || body.amountCents < 100) {
    return NextResponse.json({ error: "Valor inválido" }, { status: 400 });
  }

  const authUser = await getAuthUser();
  const idempotencyKey = generateIdempotencyKey();
  const userId = authUser?.id ?? body.userId;
  if (!userId) {
    return NextResponse.json(
      { error: "Faça login para depositar com carteira vinculada" },
      { status: 401 }
    );
  }
  const origin = getPublicAppUrl(request.nextUrl.origin);

  const customer = body.customer ?? {
    name: authUser?.user_metadata?.username ?? "Jogador",
    email: authUser?.email ?? "demo@bubblelab.local",
    cpf: "000.000.000-00",
  };

  try {
    const payment = await getPaymentService().createPayment({
      amountCents: body.amountCents,
      method: body.method ?? "pix",
      customer,
      metadata: {
        user_id: userId,
        transaction_type: "deposit",
        pack_id: body.packId ?? "custom",
      },
      webhookUrl: `${origin}/api/webhooks/venopag`,
      idempotencyKey,
    });

    try {
      const { getSupabaseServiceClient } = await import("@/lib/supabase/server");
      const supabase = getSupabaseServiceClient();
      await supabase.from("transactions").insert({
        user_id: userId,
        type: "deposit",
        amount_cents: body.amountCents,
        currency: "BRL",
        payment_provider: "venopag",
        venopag_ref: payment.id,
        idempotency_key: idempotencyKey,
        status: "pending",
        metadata: { pack_id: body.packId, method: body.method },
      });
    } catch {
      // Supabase opcional em dev local
    }

    return NextResponse.json({ payment, idempotencyKey });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Payment error" },
      { status: 502 }
    );
  }
}