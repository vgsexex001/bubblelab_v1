import { NextResponse } from "next/server";
import { requireCronAuth } from "@/lib/env";
import {
  processDueWithdrawals,
  purgeExpiredPendingRounds,
} from "@/lib/services/withdrawalCron";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function GET(request: Request) {
  if (!requireCronAuth(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const withdrawals = await processDueWithdrawals();
    let purgedRounds = 0;
    try {
      purgedRounds = await purgeExpiredPendingRounds();
    } catch {
      purgedRounds = 0;
    }

    return NextResponse.json({
      ok: true,
      withdrawals,
      purgedExpiredRounds: purgedRounds,
      at: new Date().toISOString(),
    });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Cron failed" },
      { status: 500 }
    );
  }
}