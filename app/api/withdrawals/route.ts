import { NextRequest, NextResponse } from "next/server";
import { getAuthUser } from "@/lib/auth/session";
import { getPublicAppUrl } from "@/lib/env";
import {
  getWithdrawEligibility,
  requestWithdrawal,
} from "@/lib/services/withdrawalService";

export async function GET() {
  const user = await getAuthUser();
  if (!user) {
    return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
  }

  try {
    const eligibility = await getWithdrawEligibility(user.id);
    return NextResponse.json(eligibility);
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Erro" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const user = await getAuthUser();
  if (!user) {
    return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
  }

  let body: { amountCents: number; pixKey: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }

  try {
    const result = await requestWithdrawal({
      userId: user.id,
      amountCents: body.amountCents,
      pixKey: body.pixKey,
      webhookOrigin: getPublicAppUrl(request.nextUrl.origin),
      customerEmail: user.email ?? "",
    });

    return NextResponse.json(result);
  } catch (e) {
    const message = e instanceof Error ? e.message : "Falha no saque";
    const status =
      message.includes("insuficiente") || message.includes("mínimo") ? 402 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}