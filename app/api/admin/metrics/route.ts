import { NextResponse } from "next/server";
import { getAuthUser, isAdminUser } from "@/lib/auth/session";

export async function GET() {
  const user = await getAuthUser();
  if (!isAdminUser(user)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const { getSupabaseServiceClient } = await import("@/lib/supabase/server");
    const supabase = getSupabaseServiceClient();

    const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

    const [
      { count: profileCount },
      { count: dauEvents },
      { data: deposits },
      { count: nearMissCount },
      { count: conversionCount },
    ] = await Promise.all([
      supabase.from("profiles").select("*", { count: "exact", head: true }),
      supabase
        .from("behavioral_events")
        .select("user_id", { count: "exact", head: true })
        .gte("timestamp", since),
      supabase
        .from("transactions")
        .select("amount_cents, user_id")
        .eq("type", "deposit")
        .eq("status", "completed"),
      supabase
        .from("behavioral_events")
        .select("*", { count: "exact", head: true })
        .eq("event_type", "near_miss"),
      supabase
        .from("behavioral_events")
        .select("*", { count: "exact", head: true })
        .eq("event_type", "near_miss_conversion"),
    ]);

    const totalDepositCents =
      deposits?.reduce((sum, row) => sum + (row.amount_cents ?? 0), 0) ?? 0;
    const depositors = new Set(deposits?.map((d) => d.user_id) ?? []).size;
    const avgDepositsPerUser = depositors ? (deposits?.length ?? 0) / depositors : 0;

    const nearMissTotal = nearMissCount ?? 0;
    const conversionTotal = conversionCount ?? 0;
    const nearMissConversionRate =
      nearMissTotal > 0 ? conversionTotal / nearMissTotal : 0;

    return NextResponse.json({
      generatedAt: new Date().toISOString(),
      usersRegistered: profileCount ?? 0,
      dauProxy24h: dauEvents ?? 0,
      totalDepositRevenueCents: totalDepositCents,
      avgDepositsPerDepositor: Number(avgDepositsPerUser.toFixed(2)),
      nearMissConversionRate: Number(nearMissConversionRate.toFixed(3)),
      notes: "DAU é proxy por eventos comportamentais nas últimas 24h.",
    });
  } catch {
    return NextResponse.json({
      generatedAt: new Date().toISOString(),
      usersRegistered: 0,
      dauProxy24h: 0,
      totalDepositRevenueCents: 0,
      avgDepositsPerDepositor: 0,
      nearMissConversionRate: 0,
      demo: true,
      notes: "Configure SUPABASE_SERVICE_ROLE_KEY para métricas reais.",
    });
  }
}