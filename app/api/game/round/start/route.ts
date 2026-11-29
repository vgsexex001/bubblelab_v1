import { NextRequest, NextResponse } from "next/server";
import { getAuthUser } from "@/lib/auth/session";
import { engineStartRound } from "@/lib/game/roundEngine";
import { hasServiceDb, type RoundOwner } from "@/lib/game/roundRepository";

export async function POST(request: NextRequest) {
  const user = await getAuthUser();
  const demoHeader = request.headers.get("X-Demo-Session");
  const owner: RoundOwner = user
    ? { type: "user", id: user.id }
    : { type: "demo", id: demoHeader ?? "anonymous" };

  let body: { betCents?: number; multiplier?: number };
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  const persistInDb = await hasServiceDb();

  try {
    const result = await engineStartRound({
      owner,
      betCents: body.betCents,
      multiplier: body.multiplier,
      persistInDb,
    });

    return NextResponse.json({
      ...result,
      demoSession: user ? undefined : owner.id,
      storage: persistInDb ? "postgres" : "memory",
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Falha ao iniciar rodada";
    const status = message.includes("Saldo") ? 402 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}