"use client";

import Image from "next/image";
import { useEffect } from "react";
import { AppHeader } from "@/components/shell/AppHeader";
import { PromoInstallBar } from "@/components/shell/PromoInstallBar";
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
      <div data-visual="compare-play" className="relative min-h-[620px] overflow-hidden">
        <div className="relative">
          <PromoInstallBar />
          <AppHeader />

          <div className="px-3 pb-2">
            <PlayHeroBanner />

            <MagicCard className="mt-3 border-violet-300/15 bg-[#1a0f2e]/82 px-4 py-4">
              <p className="text-center text-[11px] font-semibold uppercase tracking-[0.2em] text-violet-300/55">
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
              <div className="mt-3 rounded-xl border border-violet-400/25 bg-[#0c0618]/75 px-4 py-3 text-center text-base font-semibold text-white">
                {entryStakeCents % 100 === 0
                  ? `R$ ${entryStakeCents / 100}`
                  : centsToBRLDisplay(entryStakeCents)}
              </div>
              <div className="mt-3 rounded-2xl border border-cyan-400/45 bg-[#0a1520]/90 px-4 py-3 text-center">
                <p className="text-sm text-white/90">Recompensa mínima</p>
                <p className="mt-1 text-2xl font-black text-magic-gold">
                  {centsToBRLDisplay(minRewardCents)}
                </p>
                <p className="sr-only">
                  Valor ilustrativo da meta — não é garantia de ganho.
                </p>
                <p className="mt-1 text-[9px] leading-tight text-violet-300/45" aria-hidden>
                  Valor ilustrativo da meta — não é garantia de ganho.
                </p>
              </div>
              <div className="mt-4 space-y-2">
                <PrimaryCTA onClick={openDeposit} className="!normal-case">
                  Depositar para jogar
                </PrimaryCTA>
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
      </div>

      <DepositModal open={isDepositOpen} onClose={closeDeposit} defaultAmountCents={entryStakeCents} />
    </>
  );
}

function PlayHeroBanner() {
  return (
    <div className="relative overflow-hidden rounded-3xl border border-violet-400/35 shadow-[0_8px_32px_rgba(0,0,0,0.35)]">
      <Image
        src="/assets/ui/hero-play-banner.webp"
        alt="Estoure as bolhas e ganhe"
        width={720}
        height={200}
        className="h-[152px] w-full object-cover object-center"
        priority
      />
      <span className="absolute right-3 top-3 flex items-center gap-1 rounded-full bg-black/55 px-2 py-0.5 text-[10px] font-semibold text-white">
        <span className="h-1.5 w-1.5 rounded-full bg-red-500" />
        362 online
      </span>
    </div>
  );
}