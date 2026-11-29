"use client";

import Image from "next/image";
import { useEffect } from "react";
import { AppHeader } from "@/components/shell/AppHeader";
import { MagicCard } from "@/components/ui/magic/MagicCard";
import { ValueChip } from "@/components/ui/magic/ValueChip";
import { PrimaryCTA } from "@/components/ui/magic/PrimaryCTA";
import { DepositModal } from "@/components/ui/DepositModal";
import { entryValuesCents } from "@/lib/design/tokens";
import { centsToBRLDisplay } from "@/lib/utils/paymentUtils";
import { useGameStore } from "@/stores/gameStore";
import { useUiStore } from "@/stores/uiStore";
import { useRouter } from "next/navigation";

export default function PlayPage() {
  const router = useRouter();
  const openDeposit = useGameStore((s) => s.openDeposit);
  const isDepositOpen = useGameStore((s) => s.isDepositOpen);
  const closeDeposit = useGameStore((s) => s.closeDeposit);
  const entryStakeCents = useUiStore((s) => s.entryStakeCents);
  const setEntryStakeCents = useUiStore((s) => s.setEntryStakeCents);

  useEffect(() => {
    useGameStore.getState().closeDeposit();
  }, []);

  const minRewardCents = entryStakeCents * 10;

  return (
    <>
      <div data-visual="compare-play">
        <AppHeader />

        <div className="px-4">
        <PlayHeroBanner />

        <MagicCard className="mt-4">
          <p className="text-center text-xs font-semibold uppercase tracking-widest text-violet-300/70">
            Valor de entrada
          </p>
          <div className="mt-3 grid grid-cols-3 gap-2">
            {entryValuesCents.map((c) => (
              <ValueChip
                key={c}
                cents={c}
                selected={entryStakeCents === c}
                onClick={() => setEntryStakeCents(c)}
              />
            ))}
          </div>
          <div className="mt-3 rounded-2xl border border-violet-400/20 bg-black/30 px-4 py-3 text-center font-semibold text-white">
            {centsToBRLDisplay(entryStakeCents)}
          </div>
          <div className="mt-4 rounded-2xl border border-violet-500/20 bg-[#12061f]/80 p-4 text-center">
            <p className="text-sm text-violet-200/70">Recompensa mínima (meta da rodada)</p>
            <p className="mt-1 text-2xl font-black text-magic-gold">{centsToBRLDisplay(minRewardCents)}</p>
            <p className="mt-1 text-[10px] text-violet-300/50">
              Valor ilustrativo da meta — não é garantia de ganho.
            </p>
          </div>
          <div className="mt-5 space-y-2">
            <PrimaryCTA onClick={openDeposit}>Depositar para jogar</PrimaryCTA>
            <button
              type="button"
              onClick={() => router.push("/game?tutorial=1")}
              className="w-full rounded-full border border-violet-400/30 py-3 text-sm font-semibold text-violet-100"
            >
              Treinar grátis
            </button>
          </div>
        </MagicCard>
        </div>
      </div>

      <DepositModal open={isDepositOpen} onClose={closeDeposit} defaultAmountCents={entryStakeCents} />
    </>
  );
}

function PlayHeroBanner() {
  return (
    <div className="relative overflow-hidden rounded-3xl border border-violet-400/30 shadow-magic">
      <Image
        src="/assets/ui/hero-play-banner.webp"
        alt="Estoure as bolhas e ganhe"
        width={800}
        height={320}
        className="h-36 w-full object-cover"
        priority
      />
      <div className="absolute inset-0 bg-gradient-to-t from-[#0c0618]/85 via-transparent to-transparent" />
      <p className="absolute bottom-3 left-4 max-w-[70%] text-base font-black leading-snug text-white drop-shadow-lg">
        ESTOURE AS BOLHAS E <span className="text-magic-gold">GANHE R$</span>
      </p>
    </div>
  );
}