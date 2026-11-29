import { NextRequest, NextResponse } from "next/server";
import { getAuthUser } from "@/lib/auth/session";
import type { TargetOutcome } from "@/lib/engine/types";
import { engineResolveRound } from "@/lib/game/roundEngine";
import { hasServiceDb, type RoundOwner } from "@/lib/game/roundRepository";

export async function POST(request: NextRequest) {
  const user = await getAuthUser();
  const demoHeader = request.headers.get("X-Demo-Session");
  const owner: RoundOwner = user
    ? { type: "user", id: user.id }
    : { type: "demo", id: demoHeader ?? "anonymous" };

  let body: { gameId: string; reportedOutcome: TargetOutcome };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }

  if (!body.gameId) {
    return NextResponse.json({ error: "gameId obrigatório" }, { status: 400 });
  }

  const persistInDb = await hasServiceDb();

  try {
    const result = await engineResolveRound({
      owner,
      gameId: body.gameId,
      reportedOutcome: body.reportedOutcome,
      persistInDb,
    });
    return NextResponse.json({ ...result, storage: persistInDb ? "postgres" : "memory" });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Falha ao resolver rodada";
    const status = message.includes("expirada") ? 404 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}