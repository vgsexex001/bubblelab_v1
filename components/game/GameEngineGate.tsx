"use client";

import { useEffect, useState, type ComponentType } from "react";
import { loadPhaserScript } from "@/lib/engine/loadPhaser";

export function GameEngineGate({ trainingMode = false }: { trainingMode?: boolean }) {
  const [Engine, setEngine] = useState<ComponentType<{ trainingMode?: boolean }> | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    loadPhaserScript()
      .then(() => import("@/components/GameEngine"))
      .then((mod) => {
        if (alive) setEngine(() => mod.GameEngineConnected);
      })
      .catch(() => {
        if (alive) setFailed(true);
      });
    return () => {
      alive = false;
    };
  }, []);

  if (failed) {
    return (
      <div className="flex h-[min(72vh,560px)] w-full items-center justify-center rounded-2xl border border-red-300/40 bg-[#1a0a2e]/80 px-4 text-center text-sm text-red-100" role="alert">
        O motor do jogo não carregou. Recarregue a página.
      </div>
    );
  }

  if (!Engine) {
    return (
      <div className="flex h-[min(72vh,560px)] w-full items-center justify-center rounded-2xl border border-violet-500/20 bg-[#1a0a2e]/50 text-violet-100">
        Carregando jogo…
      </div>
    );
  }

  return <Engine trainingMode={trainingMode} />;
}
