import { NextResponse } from "next/server";
import { assertProductionEnv } from "@/lib/env";

export async function GET() {
  const missing = assertProductionEnv();
  const hasDb = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY
  );
  const hasVenoPag = Boolean(process.env.VENOPAG_API_KEY);

  return NextResponse.json({
    status: missing.length ? "degraded" : "ok",
    checks: {
      supabase: hasDb,
      venopag: hasVenoPag,
      cronSecret: Boolean(process.env.CRON_SECRET),
    },
    missingEnv: missing.length ? missing : undefined,
    ts: new Date().toISOString(),
  });
}